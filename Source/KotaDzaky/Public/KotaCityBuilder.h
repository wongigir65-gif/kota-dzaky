#pragma once

#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "KotaCityBuilder.generated.h"

class AExponentialHeightFog;
class ADirectionalLight;
class UStaticMesh;

UCLASS()
class KOTADZAKY_API AKotaCityBuilder : public AActor
{
	GENERATED_BODY()

public:
	AKotaCityBuilder();
	virtual void BeginPlay() override;
	virtual void Tick(float DeltaSeconds) override;

	void SetTimeOfDay(int32 TimeIndex);
	void ToggleFog();
	void ToggleRain();

private:
	void BuildCity();
	AActor* AddMesh(UStaticMesh* Mesh, FVector Location, FVector Scale, FLinearColor Color, float Roughness = 0.8f);
	void AddBuilding(FString Name, FVector Location, FLinearColor WallColor, FVector Size, FLinearColor SignColor);
	void AddStreetLamp(FVector Location);
	void AddSteam(FVector Location);
	void SpawnRain();

	UPROPERTY()
	TObjectPtr<UStaticMesh> CubeMesh;

	UPROPERTY()
	TObjectPtr<UStaticMesh> SphereMesh;

	UPROPERTY()
	TObjectPtr<UStaticMesh> CylinderMesh;

	UPROPERTY()
	TObjectPtr<UStaticMesh> ConeMesh;

	UPROPERTY()
	TObjectPtr<ADirectionalLight> SunLight;

	UPROPERTY()
	TObjectPtr<AExponentialHeightFog> HeightFog;

	UPROPERTY()
	TArray<TObjectPtr<AActor>> Raindrops;

	bool bFogEnabled = true;
	bool bRainEnabled = false;
	int32 CurrentTime = 1;
};
