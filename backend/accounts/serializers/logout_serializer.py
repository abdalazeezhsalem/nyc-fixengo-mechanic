from rest_framework import serializers
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.settings import api_settings
from rest_framework_simplejwt.tokens import RefreshToken

INVALID_REFRESH_TOKEN_MESSAGE = "Invalid or expired refresh token."


class LogoutSerializer(serializers.Serializer):
    refresh = serializers.CharField(write_only=True, trim_whitespace=True)

    def validate(self, attrs):
        raw_refresh = attrs["refresh"]
        request = self.context.get("request")
        user = getattr(request, "user", None)
        if user is None or not user.is_authenticated:
            raise serializers.ValidationError({"refresh": [INVALID_REFRESH_TOKEN_MESSAGE]})

        try:
            token = RefreshToken(raw_refresh)
        except TokenError:
            raise serializers.ValidationError({"refresh": [INVALID_REFRESH_TOKEN_MESSAGE]})

        token_user_id = token.get(api_settings.USER_ID_CLAIM)
        request_user_id = getattr(user, api_settings.USER_ID_FIELD, None)
        if token_user_id is None or str(token_user_id) != str(request_user_id):
            raise serializers.ValidationError({"refresh": [INVALID_REFRESH_TOKEN_MESSAGE]})

        attrs["token"] = token
        return attrs

    def save(self, **kwargs):
        token = self.validated_data["token"]
        try:
            token.blacklist()
        except TokenError:
            raise serializers.ValidationError({"refresh": [INVALID_REFRESH_TOKEN_MESSAGE]})


class LogoutResponseSerializer(serializers.Serializer):
    detail = serializers.CharField()
