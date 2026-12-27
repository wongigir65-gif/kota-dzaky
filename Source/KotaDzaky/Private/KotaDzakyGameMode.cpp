#include "KotaDzakyGameMode.h"

#include "KotaCityBuilder.h"
#include "KotaDzakyCharacter.h"
#include "Engine/World.h"

AKotaDzakyGameMode::AKotaDzakyGameMode()
{
	DefaultPawnClass = AKotaDzakyCharacter::StaticClass();
}

void AKotaDzakyGameMode::StartPlay()
{
	Super::StartPlay();
	if (GetWorld())
	{
		GetWorld()->SpawnActor<AKotaCityBuilder>(FVector::ZeroVector, FRotator::ZeroRotator);
	}
}
