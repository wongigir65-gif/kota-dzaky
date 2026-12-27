#pragma once

#include "CoreMinimal.h"
#include "GameFramework/Character.h"
#include "KotaDzakyCharacter.generated.h"

class UCameraComponent;
class USpringArmComponent;
class UStaticMesh;
class UStaticMeshComponent;

UCLASS()
class KOTADZAKY_API AKotaDzakyCharacter : public ACharacter
{
	GENERATED_BODY()

public:
	AKotaDzakyCharacter();

protected:
	virtual void SetupPlayerInputComponent(UInputComponent* PlayerInputComponent) override;

private:
	UStaticMeshComponent* AddAvatarPart(FName Name, UStaticMesh* Mesh, FVector Location, FVector Scale, FLinearColor Color, FRotator Rotation = FRotator::ZeroRotator);
	void BuildAvatar();
	void MoveForward(float Value);
	void MoveRight(float Value);
	void LookUp(float Value);
	void Turn(float Value);
	void SetDay();
	void SetDusk();
	void SetNight();
	void ToggleFog();
	void ToggleRain();

	UPROPERTY(VisibleAnywhere)
	TObjectPtr<USpringArmComponent> CameraBoom;

	UPROPERTY(VisibleAnywhere)
	TObjectPtr<UCameraComponent> FollowCamera;
};
