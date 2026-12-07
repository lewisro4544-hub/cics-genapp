FROM mirror.gcr.io/library/maven:3.9-eclipse-temurin-21 AS build
WORKDIR /app
COPY pom.xml .
RUN mvn -q -B dependency:go-offline
COPY src ./src
RUN mvn -q -B -DskipTests package

FROM mirror.gcr.io/library/eclipse-temurin:21-jre
WORKDIR /app
COPY --from=build /app/target/genapp-backend.jar app.jar
ENV PORT=8080
EXPOSE 8080
USER 1000
ENTRYPOINT ["java", "-jar", "app.jar"]
