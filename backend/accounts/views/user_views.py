from drf_spectacular.utils import extend_schema
from rest_framework import generics, status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework_simplejwt.views import TokenRefreshView

from ..serializers.login_serializer import (
    CustomerLoginSerializer,
    MechanicLoginSerializer,
    TokenPairResponseSerializer,
)
from ..serializers.logout_serializer import LogoutResponseSerializer, LogoutSerializer
from ..serializers.registration_serializer import CustomerRegistrationSerializer
from ..serializers.user_serializer import UserSerializer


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
