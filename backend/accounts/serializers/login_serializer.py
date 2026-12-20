from django.contrib.auth import authenticate, get_user_model
from rest_framework import serializers
from rest_framework_simplejwt.tokens import RefreshToken

User = get_user_model()

INVALID_CREDENTIALS_MESSAGE = "Invalid email or password."


class RoleLoginSerializer(serializers.Serializer):
    """
    Shared email/password JWT login serializer parameterized by required_role.
    Uses generic errors and dummy password hashing to prevent user enumeration
    and timing side-channels.
    """

    required_role: str | None = None

    email = serializers.EmailField()
    password = serializers.CharField(write_only=True, trim_whitespace=False)

    def validate(self, attrs):
        email = attrs.get("email", "").strip().lower()
        password = attrs.get("password", "")

        user = User.objects.filter(email__iexact=email).first()
        if user is None:
            # Equalize timing with a real password hash check when user does not exist.
            User().set_password(password)
            raise serializers.ValidationError(INVALID_CREDENTIALS_MESSAGE)

        authenticated_user = authenticate(
            request=self.context.get("request"),
            username=user.username,
            password=password,
        )

        if authenticated_user is None or not authenticated_user.is_active:
            raise serializers.ValidationError(INVALID_CREDENTIALS_MESSAGE)

        if self.required_role and authenticated_user.role != self.required_role:
            raise serializers.ValidationError(INVALID_CREDENTIALS_MESSAGE)

        refresh = RefreshToken.for_user(authenticated_user)

        return {
            "access": str(refresh.access_token),
            "refresh": str(refresh),
        }


class MechanicLoginSerializer(RoleLoginSerializer):
    required_role = User.Role.MECHANIC


class CustomerLoginSerializer(RoleLoginSerializer):
    required_role = User.Role.CUSTOMER


class TokenPairResponseSerializer(serializers.Serializer):
    access = serializers.CharField()
    refresh = serializers.CharField()