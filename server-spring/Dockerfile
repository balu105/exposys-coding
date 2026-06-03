FROM eclipse-temurin:17-jre-jammy

ARG JAR_FILE=target/*.jar
WORKDIR /app

COPY ${JAR_FILE} app.jar

EXPOSE 8080

USER 1000:1000

ENTRYPOINT ["java","-Xms256m","-Xmx512m","-jar","/app/app.jar"]
