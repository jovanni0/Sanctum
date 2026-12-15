plugins {
    alias(libs.plugins.kotlin.jvm)
    alias(libs.plugins.kotlin.serialization)
    alias(libs.plugins.ktor)
    alias(libs.plugins.pitest)
    alias(libs.plugins.kover)
}

group = "dev.jovanni0.sanctum.server"
version = "1.0-SNAPSHOT"

application {
    mainClass = "dev.jovanni0.sanctum.server.MainKt"
}

kotlin {
    jvmToolchain(25)
}

ktor {
    fatJar {
        archiveFileName.set("sanctum-server.jar")
    }
}

dependencies {
    implementation(libs.ktor.server.core)
    implementation(libs.ktor.server.netty)
    implementation(libs.ktor.server.content.negotiation)
    implementation(libs.ktor.serialization.json)
    implementation(libs.ktor.server.auth)
    implementation(libs.ktor.server.auth.jwt)
    implementation(libs.ktor.server.status.pages)
    implementation(libs.ktor.server.call.logging)
    implementation(libs.ktor.server.partial.content)
    implementation(libs.ktor.server.config.yaml)
    implementation(libs.ktor.server.cors)
    implementation(libs.ktor.client.cio)

    implementation(libs.exposed.core)
    implementation(libs.exposed.jdbc)
    implementation(libs.exposed.java.time)

    implementation(libs.flyway.core)
    implementation(libs.flyway.postgresql)

    implementation(libs.imageio.jpeg)
    implementation(libs.imageio.webp)

    implementation(libs.logback)
    implementation(libs.postgresql)
    implementation(libs.hikari)
    implementation(libs.password4j)
    implementation(libs.thumbnailator)

    testImplementation(libs.ktor.server.test.host)
    testImplementation(libs.ktor.client.content.negotiation)
    testImplementation(libs.kotlin.test.junit5)
    testImplementation(libs.junit.jupiter.params)
    testImplementation(libs.mockk)
    testImplementation(libs.testcontainers.postgresql)
    testImplementation(libs.testcontainers.junit)
}

tasks.test {
    useJUnitPlatform()
    jvmArgs("-XX:+EnableDynamicAgentLoading")
}

kover {
    reports {
        filters {
            excludes {
                classes(
                    "dev.jovanni0.sanctum.server.MainKt",
                    "dev.jovanni0.sanctum.server.ServerConfig*",
                    "*Dtos*",
                    "*Request",
                    "*Response",
                )
            }
        }
    }
}

pitest {
    pitestVersion.set("1.30.2")
    junit5PluginVersion.set("1.2.3")

    targetClasses.set(listOf(
        "dev.jovanni0.sanctum.server.account.*",
        "dev.jovanni0.sanctum.server.authentication.*",
        "dev.jovanni0.sanctum.server.authorization.*",
        "dev.jovanni0.sanctum.server.invite.*",
        "dev.jovanni0.sanctum.server.database.UniqueViolation*",
    ))
    excludedClasses.set(listOf("*Dtos*", "*Response", "*Request", "*Table", "*\$\$serializer"))
    targetTests.set(listOf("dev.jovanni0.sanctum.server.*"))

    // compiler-generated code: mutants here say nothing about your tests
    excludedMethods.set(listOf("equals", "hashCode", "toString", "copy", "component*"))
    avoidCallsTo.set(listOf("kotlin.jvm.internal", "kotlinx.coroutines"))

    timeoutConstInMillis.set(10_000)
    threads.set(2)
    outputFormats.set(listOf("HTML", "XML"))
    timestampedReports.set(false)
    jvmArgs.set(listOf("-XX:+EnableDynamicAgentLoading"))
}
