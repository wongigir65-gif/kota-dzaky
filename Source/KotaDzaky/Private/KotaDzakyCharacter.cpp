#include "KotaDzakyCharacter.h"

#include "KotaCityBuilder.h"
#include "Camera/CameraComponent.h"
#include "Components/CapsuleComponent.h"
#include "Components/StaticMeshComponent.h"
#include "EngineUtils.h"
#include "GameFramework/CharacterMovementComponent.h"
#include "GameFramework/SpringArmComponent.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "Materials/MaterialInterface.h"
#include "UObject/ConstructorHelpers.h"

AKotaDzakyCharacter::AKotaDzakyCharacter()
{
	PrimaryActorTick.bCanEverTick = false;
	bUseControllerRotationYaw = true;
	bUseControllerRotationPitch = false;
	bUseControllerRotationRoll = false;

	GetCapsuleComponent()->SetCapsuleRadius(34.0f);
	GetCapsuleComponent()->SetCapsuleHalfHeight(90.0f);
	GetCharacterMovement()->bOrientRotationToMovement = false;
	GetCharacterMovement()->MaxWalkSpeed = 460.0f;
	GetCharacterMovement()->BrakingDecelerationWalking = 1500.0f;

	CameraBoom = CreateDefaultSubobject<USpringArmComponent>(TEXT("CameraBoom"));
	CameraBoom->SetupAttachment(GetCapsuleComponent());
	CameraBoom->SetRelativeLocation(FVector(0.0f, 0.0f, 55.0f));
	CameraBoom->TargetArmLength = 390.0f;
	CameraBoom->bUsePawnControlRotation = true;
	CameraBoom->bDoCollisionTest = true;

	FollowCamera = CreateDefaultSubobject<UCameraComponent>(TEXT("FollowCamera"));
	FollowCamera->SetupAttachment(CameraBoom, USpringArmComponent::SocketName);
	FollowCamera->bUsePawnControlRotation = false;

	BuildAvatar();
}

UStaticMeshComponent* AKotaDzakyCharacter::AddAvatarPart(FName Name, UStaticMesh* Mesh, FVector Location, FVector Scale, FLinearColor Color, FRotator Rotation)
{
	UStaticMeshComponent* Part = CreateDefaultSubobject<UStaticMeshComponent>(Name);
	Part->SetupAttachment(GetCapsuleComponent());
	Part->SetStaticMesh(Mesh);
	Part->SetRelativeLocation(Location);
	Part->SetRelativeRotation(Rotation);
	Part->SetRelativeScale3D(Scale);
	Part->SetCollisionEnabled(ECollisionEnabled::NoCollision);
	Part->SetGenerateOverlapEvents(false);

	UMaterialInterface* BaseMaterial = LoadObject<UMaterialInterface>(nullptr, TEXT("/Engine/BasicShapes/BasicShapeMaterial.BasicShapeMaterial"));
	if (BaseMaterial)
	{
		UMaterialInstanceDynamic* Material = UMaterialInstanceDynamic::Create(BaseMaterial, Part);
		Material->SetVectorParameterValue(TEXT("Color"), Color);
		Material->SetVectorParameterValue(TEXT("BaseColor"), Color);
		Part->SetMaterial(0, Material);
	}
	return Part;
}

void AKotaDzakyCharacter::BuildAvatar()
{
	static ConstructorHelpers::FObjectFinder<UStaticMesh> Sphere(TEXT("/Engine/BasicShapes/Sphere.Sphere"));
	static ConstructorHelpers::FObjectFinder<UStaticMesh> Cube(TEXT("/Engine/BasicShapes/Cube.Cube"));
	static ConstructorHelpers::FObjectFinder<UStaticMesh> Cylinder(TEXT("/Engine/BasicShapes/Cylinder.Cylinder"));
	if (!Sphere.Succeeded() || !Cube.Succeeded() || !Cylinder.Succeeded()) return;

	const FLinearColor Skin(0.94f, 0.69f, 0.46f);
	const FLinearColor Hair(0.035f, 0.025f, 0.04f);
	const FLinearColor Shirt(0.025f, 0.024f, 0.032f);
	const FLinearColor Ink(0.035f, 0.023f, 0.065f);

	AddAvatarPart(TEXT("LeftLeg"), Cube.Object, FVector(0.0f, -13.0f, -49.0f), FVector(0.22f, 0.18f, 0.38f), FLinearColor(0.06f, 0.09f, 0.16f));
	AddAvatarPart(TEXT("RightLeg"), Cube.Object, FVector(0.0f, 13.0f, -49.0f), FVector(0.22f, 0.18f, 0.38f), FLinearColor(0.06f, 0.09f, 0.16f));
	AddAvatarPart(TEXT("LeftShoe"), Sphere.Object, FVector(13.0f, -14.0f, -70.0f), FVector(0.27f, 0.22f, 0.15f), FLinearColor(0.94f, 0.92f, 0.86f));
	AddAvatarPart(TEXT("RightShoe"), Sphere.Object, FVector(13.0f, 14.0f, -70.0f), FVector(0.27f, 0.22f, 0.15f), FLinearColor(0.94f, 0.92f, 0.86f));

	AddAvatarPart(TEXT("ShirtBody"), Cube.Object, FVector(0.0f, 0.0f, -4.0f), FVector(0.39f, 0.34f, 0.51f), Shirt);
	AddAvatarPart(TEXT("LeftSleeve"), Cube.Object, FVector(0.0f, -35.0f, 8.0f), FVector(0.25f, 0.16f, 0.34f), Shirt);
	AddAvatarPart(TEXT("RightSleeve"), Cube.Object, FVector(0.0f, 35.0f, 8.0f), FVector(0.25f, 0.16f, 0.34f), Shirt);
	AddAvatarPart(TEXT("OrangeStripe"), Cube.Object, FVector(39.0f, 0.0f, -6.0f), FVector(0.025f, 0.342f, 0.055f), FLinearColor(1.0f, 0.31f, 0.055f));
	AddAvatarPart(TEXT("CreamStripe"), Cube.Object, FVector(40.0f, 0.0f, -19.0f), FVector(0.026f, 0.344f, 0.028f), FLinearColor(0.94f, 0.84f, 0.67f));
	AddAvatarPart(TEXT("YellowStripe"), Cube.Object, FVector(40.0f, 0.0f, -31.0f), FVector(0.027f, 0.344f, 0.045f), FLinearColor(0.95f, 0.61f, 0.08f));
	AddAvatarPart(TEXT("LeftArm"), Cylinder.Object, FVector(0.0f, -43.0f, -16.0f), FVector(0.13f, 0.13f, 0.31f), Skin, FRotator(0.0f, 0.0f, 8.0f));
	AddAvatarPart(TEXT("RightArm"), Cylinder.Object, FVector(0.0f, 43.0f, -16.0f), FVector(0.13f, 0.13f, 0.31f), Skin, FRotator(0.0f, 0.0f, -8.0f));
	AddAvatarPart(TEXT("LeftHand"), Sphere.Object, FVector(5.0f, -44.0f, -44.0f), FVector(0.16f, 0.16f, 0.16f), Skin);
	AddAvatarPart(TEXT("RightHand"), Sphere.Object, FVector(5.0f, 44.0f, -44.0f), FVector(0.16f, 0.16f, 0.16f), Skin);

	AddAvatarPart(TEXT("Neck"), Cylinder.Object, FVector(0.0f, 0.0f, 36.0f), FVector(0.15f, 0.15f, 0.14f), Skin);
	AddAvatarPart(TEXT("Head"), Sphere.Object, FVector(0.0f, 0.0f, 76.0f), FVector(0.64f, 0.58f, 0.66f), Skin);
	AddAvatarPart(TEXT("LeftEar"), Sphere.Object, FVector(0.0f, -36.0f, 72.0f), FVector(0.18f, 0.15f, 0.21f), Skin);
	AddAvatarPart(TEXT("RightEar"), Sphere.Object, FVector(0.0f, 36.0f, 72.0f), FVector(0.18f, 0.15f, 0.21f), Skin);
	AddAvatarPart(TEXT("HairCap"), Sphere.Object, FVector(-24.0f, 0.0f, 115.0f), FVector(0.66f, 0.60f, 0.39f), Hair);
	AddAvatarPart(TEXT("HairBun"), Sphere.Object, FVector(-5.0f, 0.0f, 147.0f), FVector(0.25f, 0.25f, 0.22f), Hair);

	for (int32 Side : {-1, 1})
	{
		const float Y = Side * 19.0f;
		AddAvatarPart(Side < 0 ? TEXT("EyeLeft") : TEXT("EyeRight"), Sphere.Object, FVector(53.0f, Y, 84.0f), FVector(0.095f, 0.085f, 0.13f), Ink);
		AddAvatarPart(Side < 0 ? TEXT("EyeGlintLeft") : TEXT("EyeGlintRight"), Sphere.Object, FVector(60.0f, Y - 3.0f, 90.0f), FVector(0.036f, 0.035f, 0.042f), FLinearColor::White);
		AddAvatarPart(Side < 0 ? TEXT("EyebrowLeft") : TEXT("EyebrowRight"), Cylinder.Object, FVector(48.0f, Y, 103.0f), FVector(0.035f, 0.045f, 0.13f), Ink, FRotator(90.0f, 0.0f, 0.0f));
		AddAvatarPart(Side < 0 ? TEXT("BlushLeft") : TEXT("BlushRight"), Sphere.Object, FVector(49.0f, Side * 35.0f, 66.0f), FVector(0.035f, 0.12f, 0.12f), FLinearColor(0.91f, 0.36f, 0.35f));
	}

	AddAvatarPart(TEXT("SmileLeft"), Sphere.Object, FVector(56.0f, -10.0f, 57.0f), FVector(0.035f, 0.065f, 0.035f), Ink);
	AddAvatarPart(TEXT("SmileCenter"), Sphere.Object, FVector(56.0f, 0.0f, 53.0f), FVector(0.035f, 0.075f, 0.035f), Ink);
	AddAvatarPart(TEXT("SmileRight"), Sphere.Object, FVector(56.0f, 10.0f, 57.0f), FVector(0.035f, 0.065f, 0.035f), Ink);
}

void AKotaDzakyCharacter::SetupPlayerInputComponent(UInputComponent* PlayerInputComponent)
{
	Super::SetupPlayerInputComponent(PlayerInputComponent);

	PlayerInputComponent->BindAxis(TEXT("MoveForward"), this, &AKotaDzakyCharacter::MoveForward);
	PlayerInputComponent->BindAxis(TEXT("MoveRight"), this, &AKotaDzakyCharacter::MoveRight);
	PlayerInputComponent->BindAxis(TEXT("Turn"), this, &AKotaDzakyCharacter::Turn);
	PlayerInputComponent->BindAxis(TEXT("LookUp"), this, &AKotaDzakyCharacter::LookUp);
	PlayerInputComponent->BindAction(TEXT("Day"), IE_Pressed, this, &AKotaDzakyCharacter::SetDay);
	PlayerInputComponent->BindAction(TEXT("Dusk"), IE_Pressed, this, &AKotaDzakyCharacter::SetDusk);
	PlayerInputComponent->BindAction(TEXT("Night"), IE_Pressed, this, &AKotaDzakyCharacter::SetNight);
	PlayerInputComponent->BindAction(TEXT("Fog"), IE_Pressed, this, &AKotaDzakyCharacter::ToggleFog);
	PlayerInputComponent->BindAction(TEXT("Rain"), IE_Pressed, this, &AKotaDzakyCharacter::ToggleRain);
}

void AKotaDzakyCharacter::MoveForward(float Value)
{
	if (Controller && Value != 0.0f)
	{
		const FRotator YawRotation(0.0f, Controller->GetControlRotation().Yaw, 0.0f);
		AddMovementInput(FRotationMatrix(YawRotation).GetUnitAxis(EAxis::X), Value);
	}
}

void AKotaDzakyCharacter::MoveRight(float Value)
{
	if (Controller && Value != 0.0f)
	{
		const FRotator YawRotation(0.0f, Controller->GetControlRotation().Yaw, 0.0f);
		AddMovementInput(FRotationMatrix(YawRotation).GetUnitAxis(EAxis::Y), Value);
	}
}

void AKotaDzakyCharacter::LookUp(float Value)
{
	AddControllerPitchInput(Value);
}

void AKotaDzakyCharacter::Turn(float Value)
{
	AddControllerYawInput(Value);
}

namespace
{
	AKotaCityBuilder* FindCityBuilder(UWorld* World)
	{
		for (TActorIterator<AKotaCityBuilder> It(World); It; ++It)
		{
			return *It;
		}
		return nullptr;
	}
}

void AKotaDzakyCharacter::SetDay()
{
	if (AKotaCityBuilder* City = FindCityBuilder(GetWorld())) City->SetTimeOfDay(0);
}

void AKotaDzakyCharacter::SetDusk()
{
	if (AKotaCityBuilder* City = FindCityBuilder(GetWorld())) City->SetTimeOfDay(1);
}

void AKotaDzakyCharacter::SetNight()
{
	if (AKotaCityBuilder* City = FindCityBuilder(GetWorld())) City->SetTimeOfDay(2);
}

void AKotaDzakyCharacter::ToggleFog()
{
	if (AKotaCityBuilder* City = FindCityBuilder(GetWorld())) City->ToggleFog();
}

void AKotaDzakyCharacter::ToggleRain()
{
	if (AKotaCityBuilder* City = FindCityBuilder(GetWorld())) City->ToggleRain();
}
