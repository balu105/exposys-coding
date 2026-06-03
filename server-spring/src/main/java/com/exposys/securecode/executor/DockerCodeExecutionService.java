package com.exposys.securecode.executor;

import com.exposys.securecode.dto.ExecutionResult;
import org.springframework.context.annotation.Primary;
import org.springframework.stereotype.Service;

import java.io.*;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Duration;
import java.time.Instant;
import java.util.*;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicReference;

/**
 * Docker-backed secure code execution service.
 * Uses the host `docker` CLI to run isolated containers with strict resource limits.
 */
@Service
@Primary
public class DockerCodeExecutionService implements CodeExecutionService {

    private static final Map<String, LanguageConfig> LANG = new HashMap<>();

    static {
        LANG.put("python", new LanguageConfig("python:3.11-slim", "main.py", "python3 main.py", false));
        LANG.put("javascript", new LanguageConfig("node:18-alpine", "main.js", "node main.js", false));
        LANG.put("java", new LanguageConfig("openjdk:17-slim", "Main.java", "javac Main.java && java -cp . Main", true));
        LANG.put("c", new LanguageConfig("gcc:11-bullseye", "main.c", "gcc main.c -O2 -o main && ./main", true));
        LANG.put("cpp", new LanguageConfig("gcc:11-bullseye", "main.cpp", "g++ main.cpp -O2 -o main && ./main", true));
    }

    private static class LanguageConfig {
        String image;
        String fileName;
        String runCommand;
        boolean compiled;

        LanguageConfig(String image, String fileName, String runCommand, boolean compiled) {
            this.image = image;
            this.fileName = fileName;
            this.runCommand = runCommand;
            this.compiled = compiled;
        }
    }

    @Override
    public ExecutionResult run(String language, String code, String stdin, Integer timeLimitMs, Integer memoryLimitMb) {
        Instant start = Instant.now();

        language = (language == null) ? "python" : language.toLowerCase();
        LanguageConfig cfg = LANG.getOrDefault(language, LANG.get("python"));

        Path tempDir = null;
        AtomicReference<Process> processRef = new AtomicReference<>();
        String stdout = "";
        String stderr = "";

        try {
            tempDir = Files.createTempDirectory("exec-");
            Path src = tempDir.resolve(cfg.fileName);
            Files.writeString(src, code == null ? "" : code);

            List<String> cmd = new ArrayList<>();
            cmd.add("docker");
            cmd.add("run");
            cmd.add("--rm");
            cmd.add("-i");
            cmd.add("--network");
            cmd.add("none");
            cmd.add("--pids-limit");
            cmd.add("64");
            cmd.add("--memory");
            cmd.add((memoryLimitMb == null ? 256 : memoryLimitMb) + "m");
            cmd.add("--memory-swap");
            cmd.add((memoryLimitMb == null ? 256 : memoryLimitMb) + "m");
            cmd.add("--cpus");
            cmd.add("0.5");
            cmd.add("--cap-drop");
            cmd.add("ALL");
            cmd.add("--security-opt");
            cmd.add("no-new-privileges:true");
            cmd.add("-w");
            cmd.add("/workspace");
            cmd.add("-v");
            // mount the tempDir as workspace (rw) only - limited access to host
            cmd.add(tempDir.toAbsolutePath().toString() + ":/workspace:rw");
            // image
            cmd.add(cfg.image);
            // command inside container
            cmd.add("/bin/sh");
            cmd.add("-c");

            // Build execution command inside container
            String innerCmd = cfg.runCommand;
            // If stdin provided, pipe it into the program
            if (stdin != null && !stdin.isEmpty()) {
                // write stdin to file inside workspace and redirect
                innerCmd = "cat <<'STDIN' > /workspace/.stdin && (" + innerCmd + ") < /workspace/.stdin && rm -f /workspace/.stdin; STDIN\n" + stdin + "\nSTDIN";
            }

            cmd.add(innerCmd);

            ProcessBuilder pb = new ProcessBuilder(cmd);
            pb.redirectErrorStream(true);

            processRef.set(pb.start());

            // Capture output asynchronously
            StringBuilder outputBuilder = new StringBuilder();
            var executor = Executors.newSingleThreadExecutor();
            executor.submit(() -> {
                try (InputStream is = processRef.get().getInputStream();
                     BufferedReader r = new BufferedReader(new InputStreamReader(is))) {
                    String line;
                    while ((line = r.readLine()) != null) {
                        outputBuilder.append(line).append('\n');
                    }
                } catch (IOException ignored) {
                }
            });
            Process process = processRef.get();            boolean finished = process.waitFor((timeLimitMs == null ? 5000 : timeLimitMs) + 2000L, TimeUnit.MILLISECONDS);
            if (!finished) {
                process.destroyForcibly();
                return new ExecutionResult("Time Limit Exceeded", stdin == null ? "" : stdin, "", "", Duration.between(start, Instant.now()).toMillis() + "ms", (memoryLimitMb == null ? 256 : memoryLimitMb) + "MB", null);
            }

            executor.shutdownNow();
            stdout = outputBuilder.toString().trim();

            int exit = process.exitValue();
            String status = exit == 0 ? "Accepted" : "Runtime Error";

            String time = Duration.between(start, Instant.now()).toMillis() + "ms";
            String memory = (memoryLimitMb == null ? 256 : memoryLimitMb) + "MB";

            return new ExecutionResult(status, stdin == null ? "" : stdin, "", stdout, time, memory, stderr == null ? null : stderr);

        } catch (IOException e) {
            return new ExecutionResult("Error", stdin == null ? "" : stdin, "", "", Duration.between(start, Instant.now()).toMillis() + "ms", (memoryLimitMb == null ? 256 : memoryLimitMb) + "MB", e.getMessage());
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            return new ExecutionResult("Error", stdin == null ? "" : stdin, "", "", Duration.between(start, Instant.now()).toMillis() + "ms", (memoryLimitMb == null ? 256 : memoryLimitMb) + "MB", "Interrupted");
        } finally {
            // Cleanup temp dir
            if (tempDir != null) {
                try {
                    Files.walk(tempDir)
                            .sorted(Comparator.reverseOrder())
                            .forEach(p -> {
                                try { Files.deleteIfExists(p); } catch (IOException ignored) {}
                            });
                } catch (IOException ignored) {}
            }
            Process process = processRef.get();
            if (process != null && process.isAlive()) process.destroyForcibly();
        }
    }
}
