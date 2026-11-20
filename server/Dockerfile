# ---- build ----
FROM eclipse-temurin:25-jdk AS build
WORKDIR /build

# build files first, so the dependency layer is reused until they change
COPY gradlew settings.gradle.kts build.gradle.kts gradle.properties ./
COPY gradle ./gradle
RUN ./gradlew dependencies --no-daemon > /dev/null

COPY src ./src
RUN ./gradlew buildFatJar --no-daemon


# ---- run ----
FROM eclipse-temurin:25-jre-alpine
WORKDIR /app

RUN addgroup -S sanctum \
    && adduser -S sanctum -G sanctum \
    && mkdir -p /app/files \
    && chown sanctum:sanctum /app/files

COPY --from=build /build/build/libs/sanctum-server.jar app.jar

USER sanctum
ENTRYPOINT ["java", "-jar", "app.jar"]
