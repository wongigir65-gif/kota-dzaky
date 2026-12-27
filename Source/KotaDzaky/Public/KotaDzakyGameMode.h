#pragma once

#include "CoreMinimal.h"
#include "GameFramework/GameModeBase.h"
#include "KotaDzakyGameMode.generated.h"

UCLASS()
class KOTADZAKY_API AKotaDzakyGameMode : public AGameModeBase
{
	GENERATED_BODY()

public:
	AKotaDzakyGameMode();
	virtual void StartPlay() override;
};
