plugins {
    alias(libs.plugins.spring.boot)
}

springBoot {
    mainClass.set("app.dodb.guessimate.application.GuessimateApplication")
}

dependencies {
    runtimeOnly(libs.postgresql)
    runtimeOnly(libs.micrometer.registry.prometheus)

    implementation(project(":guessimate-session:api"))
    implementation(project(":guessimate-lobby:api"))
    implementation(project(":guessimate-session:application"))
    implementation(project(":guessimate-lobby:application"))

    implementation(libs.smd.spring.boot.starter)
    implementation(libs.spring.boot.starter.web)
    implementation(libs.spring.boot.starter.actuator)

    implementation(libs.opentelemetry.exporter.otlp)
    implementation(libs.opentelemetry.sdk)

    acceptanceTestImplementation(project(":guessimate-session:api"))
    acceptanceTestImplementation(project(":guessimate-session:application"))
    acceptanceTestImplementation(libs.spring.boot.starter.data.jpa)
    acceptanceTestImplementation(libs.testcontainers.postgresql)
    acceptanceTestImplementation(testFixtures(project(":guessimate-session:api")))
    acceptanceTestImplementation(testFixtures(project(":guessimate-lobby:api")))
}
