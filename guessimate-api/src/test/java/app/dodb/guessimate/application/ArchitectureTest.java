package app.dodb.guessimate.application;

import com.tngtech.archunit.core.domain.JavaClasses;
import com.tngtech.archunit.core.importer.ClassFileImporter;
import com.tngtech.archunit.library.Architectures;
import org.junit.jupiter.api.Test;

import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.noClasses;

class ArchitectureTest {

    private static final JavaClasses GUESSIMATE = new ClassFileImporter().importPackages("app.dodb.guessimate");

    @Test
    void layers_onlyUseTheLayersTheyMay() {
        Architectures.layeredArchitecture()
            .consideringAllDependencies()
            .layer("Api").definedBy("..api..")
            .layer("Application").definedBy("..application..")
            .layer("Domain").definedBy("..domain..")
            .layer("Driving Adapter").definedBy("..drivingadapter..")
            .layer("Driven Adapter").definedBy("..drivenadapter..")
            .layer("Port").definedBy("..port..")
            .layer("UseCase").definedBy("..usecase..")
            .whereLayer("Api").mayOnlyBeAccessedByLayers("Application", "Domain", "Driving Adapter", "Driven Adapter", "Port", "UseCase")
            .whereLayer("Application").mayNotBeAccessedByAnyLayer()
            .whereLayer("Domain").mayOnlyBeAccessedByLayers("Driven Adapter", "Port", "UseCase")
            .whereLayer("Driving Adapter").mayOnlyBeAccessedByLayers("Application", "Driven Adapter")
            .whereLayer("Driven Adapter").mayOnlyBeAccessedByLayers("Application")
            .whereLayer("Port").mayOnlyBeAccessedByLayers("Driven Adapter", "UseCase")
            .whereLayer("UseCase").mayOnlyBeAccessedByLayers("Application")
            .check(GUESSIMATE);
    }

    @Test
    void domain_doesNotDependOnSpring() {
        noClasses().that().resideInAPackage("..domain..")
            .should().dependOnClassesThat().resideInAPackage("org.springframework..")
            .check(GUESSIMATE);
    }
}
