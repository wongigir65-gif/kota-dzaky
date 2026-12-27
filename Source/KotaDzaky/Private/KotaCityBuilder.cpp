#include "KotaCityBuilder.h"

#include "Components/ExponentialHeightFogComponent.h"
#include "Components/PointLightComponent.h"
#include "Components/StaticMeshComponent.h"
#include "Components/DirectionalLightComponent.h"
#include "Engine/DirectionalLight.h"
#include "Engine/ExponentialHeightFog.h"
#include "Engine/PointLight.h"
#include "Engine/StaticMeshActor.h"
#include "Engine/World.h"
#include "EngineUtils.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "Materials/Material.h"
#include "Components/TextRenderComponent.h"
#include "Engine/TextRenderActor.h"
#include "UObject/ConstructorHelpers.h"

AKotaCityBuilder::AKotaCityBuilder()
{
	PrimaryActorTick.bCanEverTick = true;

	static ConstructorHelpers::FObjectFinder<UStaticMesh> Cube(TEXT("/Engine/BasicShapes/Cube.Cube"));
	static ConstructorHelpers::FObjectFinder<UStaticMesh> Sphere(TEXT("/Engine/BasicShapes/Sphere.Sphere"));
	static ConstructorHelpers::FObjectFinder<UStaticMesh> Cylinder(TEXT("/Engine/BasicShapes/Cylinder.Cylinder"));
	static ConstructorHelpers::FObjectFinder<UStaticMesh> Cone(TEXT("/Engine/BasicShapes/Cone.Cone"));
	if (Cube.Succeeded()) CubeMesh = Cube.Object;
	if (Sphere.Succeeded()) SphereMesh = Sphere.Object;
	if (Cylinder.Succeeded()) CylinderMesh = Cylinder.Object;
	if (Cone.Succeeded()) ConeMesh = Cone.Object;
}

void AKotaCityBuilder::BeginPlay()
{
	Super::BeginPlay();
	BuildCity();
}

void AKotaCityBuilder::Tick(float DeltaSeconds)
{
	Super::Tick(DeltaSeconds);
	if (!bRainEnabled) return;

	for (AActor* Drop : Raindrops)
	{
		if (!IsValid(Drop)) continue;
		FVector Position = Drop->GetActorLocation();
		Position.Z -= 1100.0f * DeltaSeconds;
		if (Position.Z < 10.0f)
		{
			Position.Z = FMath::FRandRange(500.0f, 1900.0f);
			Position.X = FMath::FRandRange(-3600.0f, 3600.0f);
			Position.Y = FMath::FRandRange(-3600.0f, 3600.0f);
		}
		Drop->SetActorLocation(Position);
	}
}

AActor* AKotaCityBuilder::AddMesh(UStaticMesh* Mesh, FVector Location, FVector Scale, FLinearColor Color, float Roughness)
{
	if (!Mesh || !GetWorld()) return nullptr;

	AStaticMeshActor* MeshActor = GetWorld()->SpawnActor<AStaticMeshActor>(Location, FRotator::ZeroRotator);
	if (!MeshActor) return nullptr;

	UStaticMeshComponent* Component = MeshActor->GetStaticMeshComponent();
	Component->SetStaticMesh(Mesh);
	Component->SetMobility(EComponentMobility::Movable);
	Component->SetWorldScale3D(Scale);
	Component->SetCollisionProfileName(TEXT("BlockAll"));

	UMaterialInterface* BaseMaterial = LoadObject<UMaterialInterface>(nullptr, TEXT("/Engine/BasicShapes/BasicShapeMaterial.BasicShapeMaterial"));
	if (BaseMaterial)
	{
		UMaterialInstanceDynamic* Material = UMaterialInstanceDynamic::Create(BaseMaterial, MeshActor);
		Material->SetVectorParameterValue(TEXT("Color"), Color);
		Material->SetVectorParameterValue(TEXT("BaseColor"), Color);
		Material->SetScalarParameterValue(TEXT("Roughness"), Roughness);
		Component->SetMaterial(0, Material);
	}
	return MeshActor;
}

void AKotaCityBuilder::AddBuilding(FString Name, FVector Location, FLinearColor WallColor, FVector Size, FLinearColor SignColor)
{
	AddMesh(CubeMesh, Location + FVector(0.0f, 0.0f, Size.Z * 0.5f), Size / 100.0f, WallColor);
	AddMesh(CubeMesh, Location + FVector(0.0f, 0.0f, Size.Z + 18.0f), FVector(Size.X / 92.0f, Size.Y / 92.0f, 0.18f), FLinearColor(0.12f, 0.10f, 0.09f));

	AActor* Sign = AddMesh(CubeMesh, Location + FVector(0.0f, -Size.Y * 0.5f - 8.0f, Size.Z * 0.72f), FVector(Size.X / 110.0f, 0.12f, 0.42f), SignColor);
	if (Sign)
	{
		ATextRenderActor* Label = GetWorld()->SpawnActor<ATextRenderActor>(Location + FVector(0.0f, -Size.Y * 0.5f - 16.0f, Size.Z * 0.72f), FRotator(0.0f, 90.0f, 0.0f));
		if (Label)
		{
			UTextRenderComponent* Text = Label->GetTextRender();
			Text->SetText(FText::FromString(Name));
			Text->SetWorldSize(42.0f);
			Text->SetTextRenderColor(FColor(255, 244, 214));
			Text->SetHorizontalAlignment(EHorizTextAligment::EHTA_Center);
		}
	}

	AddMesh(CubeMesh, Location + FVector(0.0f, -Size.Y * 0.5f - 5.0f, 95.0f), FVector(0.34f, 0.12f, 0.5f), FLinearColor(0.12f, 0.08f, 0.06f));
}

void AKotaCityBuilder::AddStreetLamp(FVector Location)
{
	AddMesh(CylinderMesh, Location + FVector(0.0f, 0.0f, 185.0f), FVector(0.07f, 0.07f, 3.7f), FLinearColor(0.12f, 0.13f, 0.14f));
	AddMesh(CubeMesh, Location + FVector(0.0f, 0.0f, 365.0f), FVector(0.48f, 0.48f, 0.12f), FLinearColor(1.0f, 0.75f, 0.38f), 0.25f);

	if (APointLight* Lamp = GetWorld()->SpawnActor<APointLight>(Location + FVector(0.0f, 0.0f, 355.0f), FRotator::ZeroRotator))
	{
		Lamp->GetLightComponent()->SetLightColor(FLinearColor(1.0f, 0.67f, 0.32f));
		Lamp->GetLightComponent()->SetIntensity(1700.0f);
		Lamp->GetLightComponent()->SetAttenuationRadius(950.0f);
		Lamp->GetLightComponent()->SetCastShadows(true);
	}
}

void AKotaCityBuilder::AddSteam(FVector Location)
{
	for (int32 Index = 0; Index < 5; ++Index)
	{
		const float Height = 25.0f + Index * 38.0f;
		const float Drift = Index * 13.0f;
		AddMesh(SphereMesh, Location + FVector(Drift, 0.0f, Height), FVector(0.12f + Index * 0.015f), FLinearColor(0.72f, 0.76f, 0.78f), 1.0f);
	}
}

void AKotaCityBuilder::BuildCity()
{
	AddMesh(CubeMesh, FVector(0.0f, 0.0f, -140.0f), FVector(90.0f, 90.0f, 1.04f), FLinearColor(0.17f, 0.19f, 0.18f), 0.96f);

	// Wet, dark asphalt and a compact crossroads anchor the walkable neighborhood.
	AddMesh(CubeMesh, FVector(0.0f, 0.0f, -92.0f), FVector(2.6f, 80.0f, 0.08f), FLinearColor(0.045f, 0.065f, 0.075f), 0.12f);
	AddMesh(CubeMesh, FVector(0.0f, 0.0f, -91.0f), FVector(80.0f, 2.6f, 0.08f), FLinearColor(0.045f, 0.065f, 0.075f), 0.12f);

	for (int32 Index = -7; Index <= 7; ++Index)
	{
		AddMesh(CubeMesh, FVector(Index * 430.0f, 0.0f, -86.0f), FVector(1.1f, 0.32f, 0.025f), FLinearColor(0.86f, 0.73f, 0.45f), 0.45f);
		AddMesh(CubeMesh, FVector(0.0f, Index * 430.0f, -86.0f), FVector(0.32f, 1.1f, 0.025f), FLinearColor(0.86f, 0.73f, 0.45f), 0.45f);
	}

	AddBuilding(TEXT("WARUNG BU SRI"), FVector(-820.0f, -1450.0f, -85.0f), FLinearColor(0.55f, 0.25f, 0.12f), FVector(680.0f, 520.0f, 300.0f), FLinearColor(0.12f, 0.38f, 0.21f));
	AddBuilding(TEXT("MINIMARKET"), FVector(870.0f, -1480.0f, -85.0f), FLinearColor(0.17f, 0.29f, 0.48f), FVector(760.0f, 560.0f, 340.0f), FLinearColor(0.1f, 0.28f, 0.72f));
	AddBuilding(TEXT("KOPDES"), FVector(-920.0f, 1450.0f, -85.0f), FLinearColor(0.63f, 0.48f, 0.27f), FVector(760.0f, 580.0f, 320.0f), FLinearColor(0.64f, 0.34f, 0.12f));
	AddBuilding(TEXT("BENGKEL PAK JOKO"), FVector(930.0f, 1450.0f, -85.0f), FLinearColor(0.33f, 0.35f, 0.36f), FVector(780.0f, 580.0f, 300.0f), FLinearColor(0.76f, 0.19f, 0.12f));
	AddBuilding(TEXT("RUMAH DZAKY"), FVector(-2100.0f, -300.0f, -85.0f), FLinearColor(0.79f, 0.66f, 0.48f), FVector(580.0f, 560.0f, 340.0f), FLinearColor(0.2f, 0.28f, 0.4f));
	AddBuilding(TEXT("RUMAH NPC"), FVector(2100.0f, 300.0f, -85.0f), FLinearColor(0.59f, 0.66f, 0.49f), FVector(600.0f, 560.0f, 310.0f), FLinearColor(0.26f, 0.36f, 0.22f));
	AddBuilding(TEXT("RUMAH WARGA"), FVector(-2150.0f, 1850.0f, -85.0f), FLinearColor(0.57f, 0.48f, 0.43f), FVector(560.0f, 540.0f, 300.0f), FLinearColor(0.37f, 0.24f, 0.18f));
	AddBuilding(TEXT("RUMAH WARGA"), FVector(2200.0f, -1850.0f, -85.0f), FLinearColor(0.65f, 0.58f, 0.43f), FVector(600.0f, 540.0f, 320.0f), FLinearColor(0.25f, 0.31f, 0.2f));

	for (int32 Index = -5; Index <= 5; ++Index)
	{
		AddStreetLamp(FVector(Index * 650.0f, -220.0f, -90.0f));
		AddStreetLamp(FVector(-220.0f, Index * 650.0f, -90.0f));
	}

	AddSteam(FVector(-820.0f, -1760.0f, -75.0f));
	AddSteam(FVector(930.0f, 1740.0f, -75.0f));

	if (ADirectionalLight* Sun = GetWorld()->SpawnActor<ADirectionalLight>(FVector::ZeroVector, FRotator(-38.0f, -35.0f, 0.0f)))
	{
		SunLight = Sun;
		SunLight->GetLightComponent()->SetIntensity(7.0f);
		SunLight->GetLightComponent()->SetLightColor(FLinearColor(1.0f, 0.82f, 0.64f));
	}

	HeightFog = GetWorld()->SpawnActor<AExponentialHeightFog>(FVector(0.0f, 0.0f, 120.0f), FRotator::ZeroRotator);
	if (HeightFog)
	{
		UExponentialHeightFogComponent* Fog = HeightFog->GetComponent();
		Fog->FogDensity = 0.018f;
		Fog->FogHeightFalloff = 0.22f;
		Fog->FogInscatteringColor = FLinearColor(0.42f, 0.48f, 0.55f);
		Fog->bEnableVolumetricFog = true;
	}

	SetTimeOfDay(CurrentTime);
}

void AKotaCityBuilder::SetTimeOfDay(int32 TimeIndex)
{
	CurrentTime = FMath::Clamp(TimeIndex, 0, 2);
	if (!SunLight) return;

	UDirectionalLightComponent* Sun = SunLight->GetLightComponent();
	if (CurrentTime == 0)
	{
		SunLight->SetActorRotation(FRotator(-62.0f, -35.0f, 0.0f));
		Sun->SetIntensity(8.0f);
		Sun->SetLightColor(FLinearColor(1.0f, 0.93f, 0.79f));
	}
	else if (CurrentTime == 1)
	{
		SunLight->SetActorRotation(FRotator(-12.0f, -28.0f, 0.0f));
		Sun->SetIntensity(3.0f);
		Sun->SetLightColor(FLinearColor(1.0f, 0.47f, 0.22f));
	}
	else
	{
		SunLight->SetActorRotation(FRotator(-4.0f, -30.0f, 0.0f));
		Sun->SetIntensity(0.12f);
		Sun->SetLightColor(FLinearColor(0.24f, 0.34f, 0.62f));
	}
}

void AKotaCityBuilder::ToggleFog()
{
	bFogEnabled = !bFogEnabled;
	if (HeightFog) HeightFog->GetComponent()->SetFogDensity(bFogEnabled ? 0.018f : 0.0f);
}

void AKotaCityBuilder::ToggleRain()
{
	bRainEnabled = !bRainEnabled;
	if (bRainEnabled && Raindrops.IsEmpty()) SpawnRain();
}

void AKotaCityBuilder::SpawnRain()
{
	for (int32 Index = 0; Index < 140; ++Index)
	{
		const FVector Position(
			FMath::FRandRange(-3600.0f, 3600.0f),
			FMath::FRandRange(-3600.0f, 3600.0f),
			FMath::FRandRange(100.0f, 1900.0f));
		if (AActor* Drop = AddMesh(CubeMesh, Position, FVector(0.018f, 0.018f, 0.7f), FLinearColor(0.48f, 0.6f, 0.72f), 0.15f))
		{
			Drop->SetActorEnableCollision(false);
			Raindrops.Add(Drop);
		}
	}
}
