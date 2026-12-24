dependencies {
    implementation(libs.smd.api)
    implementation(project(":guessimate-session:api"))

    testFixturesImplementation(libs.smd.api)
    testFixturesImplementation(project(":guessimate-session:api"))
    testFixturesImplementation(testFixtures(project(":guessimate-session:api")))
}
