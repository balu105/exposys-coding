import 'dotenv/config';
import { runAgainstTestCases } from './modules/compiler/onecompiler.js';

const code = `import java.util.Scanner;
public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int a = sc.nextInt();
        int b = sc.nextInt();
        System.out.println(a+b);
    }
}`;

async function test() {
  try {
    const result = await runAgainstTestCases({
      code,
      language: 'java',
      testCases: [{ input: '100 200', expected_output: '300' }]
    });
    console.log(JSON.stringify(result, null, 2));
  } catch (err) {
    console.error("ERROR", err);
  }
}

test();
