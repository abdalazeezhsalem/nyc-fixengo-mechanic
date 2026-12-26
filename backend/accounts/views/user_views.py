from drf_spectacular.utils import extend_schema
from rest_framework import generics, serializers, status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenRefreshView

from ..serializers.login_serializer import (
    CustomerLoginSerializer,
    MechanicLoginSerializer,
    TokenPairResponseSerializer,
)
from ..serializers.logout_serializer import LogoutResponseSerializer, LogoutSerializer
from ..serializers.registration_serializer import CustomerRegistrationSerializer
from ..serializers.user_serializer import UserSerializer
from ..social import (
    SocialAuthConfigError,
    SocialAuthEmailRequiredError,
    SocialAuthError,
    SocialAuthForbiddenError,
    SocialAuthInvalidTokenError,
    get_or_create_social_customer,
    verify_facebook_access_token,
    verify_google_id_token,
)


class MechanicLoginView(generics.GenericAPIView):
    permission_classes = [AllowAny]
    throttle_scope = "login"
    serializer_class = MechanicLoginSerializer

    @extend_schema(responses={200: TokenPairResponseSerializer})
    def post(self, request):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        return Response(serializer.validated_data, status=status.HTTP_200_OK)


class CustomerLoginView(generics.GenericAPIView):
    permission_classes = [AllowAny]
    throttle_scope = "login"
    serializer_class = CustomerLoginSerializer

    @extend_schema(responses={200: TokenPairResponseSerializer})
    def post(self, request):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        return Response(serializer.validated_data, status=status.HTTP_200_OK)


class CustomerRegisterView(generics.GenericAPIView):
    permission_classes = [AllowAny]
    throttle_scope = "register"
    serializer_class = CustomerRegistrationSerializer

    @extend_schema(responses={201: UserSerializer})
    def post(self, request):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        return Response(UserSerializer(user).data, status=status.HTTP_201_CREATED)


class CurrentUserView(generics.RetrieveAPIView):
    permission_classes = [IsAuthenticated]
    serializer_class = UserSerializer

    def get_object(self):
        return self.request.user


class LogoutView(generics.GenericAPIView):
    permission_classes = [IsAuthenticated]
    serializer_class = LogoutSerializer

    @extend_schema(request=LogoutSerializer, responses={200: LogoutResponseSerializer})
    def post(self, request):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response({"detail": "Logged out successfully."}, status=status.HTTP_200_OK)


class PublicTokenRefreshView(TokenRefreshView):
    permission_classes = [AllowAny]


class GoogleLoginRequestSerializer(serializers.Serializer):
    credential = serializers.CharField(write_only=True)


class FacebookLoginRequestSerializer(serializers.Serializer):
    access_token = serializers.CharField(write_only=True)


def _issue_social_token_response(profile: dict) -> Response:
    user = get_or_create_social_customer(
        email=profile["email"],
        first_name=profile.get("first_name", ""),
        last_name=profile.get("last_name", ""),
    )
    refresh = RefreshToken.for_user(user)
    return Response(
        {
            "access": str(refresh.access_token),
            "refresh": str(refresh),
        },
        status=status.HTTP_200_OK,
    )


def _handle_social_error(exc: SocialAuthError) -> Response:
    if isinstance(exc, SocialAuthConfigError):
        return Response({"detail": str(exc)}, status=status.HTTP_503_SERVICE_UNAVAILABLE)
    if isinstance(exc, SocialAuthForbiddenError):
        return Response({"detail": str(exc)}, status=status.HTTP_403_FORBIDDEN)
    if isinstance(exc, SocialAuthEmailRequiredError):
        return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)
    if isinstance(exc, SocialAuthInvalidTokenError):
        return Response({"detail": str(exc)}, status=status.HTTP_401_UNAUTHORIZED)
    return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)


class GoogleLoginView(generics.GenericAPIView):
    permission_classes = [AllowAny]
    throttle_scope = "login"
    serializer_class = GoogleLoginRequestSerializer

    @extend_schema(responses={200: TokenPairResponseSerializer})
    def post(self, request):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            profile = verify_google_id_token(serializer.validated_data["credential"])
            return _issue_social_token_response(profile)
        except SocialAuthError as exc:
            return _handle_social_error(exc)


class FacebookLoginView(generics.GenericAPIView):
    permission_classes = [AllowAny]
    throttle_scope = "login"
    serializer_class = FacebookLoginRequestSerializer

    @extend_schema(responses={200: TokenPairResponseSerializer})
    def post(self, request):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            profile = verify_facebook_access_token(serializer.validated_data["access_token"])
            return _issue_social_token_response(profile)
        except SocialAuthError as exc:
            return _handle_social_error(exc)
