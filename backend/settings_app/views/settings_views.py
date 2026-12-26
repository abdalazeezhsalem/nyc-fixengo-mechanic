from rest_framework import generics, status
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle

from accounts.permissions import IsMechanic

from ..models import BusinessSettings, RepairPhoto, Testimonial
from ..serializers.settings_serializers import (
    BusinessSettingsSerializer,
    RepairPhotoCreateSerializer,
    RepairPhotoSerializer,
    RepairPhotoUpdateSerializer,
    TestimonialCreateSerializer,
    TestimonialModerationSerializer,
    TestimonialSerializer,
)
from ..storage import (
    InvalidImageError,
    StorageConfigurationError,
    StorageUploadError,
    delete_repair_photo,
    upload_repair_photo,
)


class BusinessSettingsView(generics.RetrieveUpdateAPIView):
    serializer_class = BusinessSettingsSerializer
    permission_classes = [IsAuthenticated]
    http_method_names = ["get", "patch", "head", "options"]

    def get_permissions(self):
        if self.request.method == "GET":
            return [AllowAny()]
        return [IsAuthenticated(), IsMechanic()]

    def get_object(self):
        return BusinessSettings.get_singleton()


class TestimonialListView(generics.ListCreateAPIView):
    throttle_scope = "review_create"

    def get_permissions(self):
        if self.request.method == "GET":
            return [AllowAny()]
        return [IsAuthenticated()]

    def get_throttles(self):
        throttles = super().get_throttles()
        if self.request.method != "POST":
            return [t for t in throttles if not isinstance(t, ScopedRateThrottle)]
        return throttles

    def get_serializer_class(self):
        if self.request.method == "POST":
            return TestimonialCreateSerializer
        return TestimonialSerializer

    def get_queryset(self):
        return Testimonial.objects.filter(is_published=True).order_by("-created_at", "-id")

    def create(self, request, *args, **kwargs):
        serializer = TestimonialCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = request.user
        default_name = f"{user.first_name} {user.last_name}".strip() or user.username
        author_name = serializer.validated_data.get("author_name") or default_name
        testimonial = Testimonial.objects.create(
            author=user,
            author_name=author_name,
            borough=serializer.validated_data["borough"],
            vehicle_label=serializer.validated_data.get("vehicle_label", ""),
            rating=serializer.validated_data.get("rating", 5),
            comment=serializer.validated_data["comment"],
            is_published=True,
        )
        return Response(
            TestimonialSerializer(testimonial).data,
            status=status.HTTP_201_CREATED,
        )


class TestimonialManageListView(generics.ListAPIView):
    serializer_class = TestimonialSerializer
    permission_classes = [IsAuthenticated, IsMechanic]

    def get_queryset(self):
        return Testimonial.objects.all().order_by("-created_at", "-id")


class TestimonialDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = Testimonial.objects.all()
    permission_classes = [IsAuthenticated, IsMechanic]
    http_method_names = ["get", "patch", "delete", "head", "options"]

    def get_serializer_class(self):
        if self.request.method == "PATCH":
            return TestimonialModerationSerializer
        return TestimonialSerializer

    def patch(self, request, *args, **kwargs):
        instance = self.get_object()
        serializer = TestimonialModerationSerializer(instance, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        updated = serializer.save()
        return Response(TestimonialSerializer(updated).data, status=status.HTTP_200_OK)


class RepairPhotoListCreateView(generics.ListCreateAPIView):
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get_permissions(self):
        if self.request.method == "GET":
            return [AllowAny()]
        return [IsAuthenticated(), IsMechanic()]

    def get_serializer_class(self):
        if self.request.method == "POST":
            return RepairPhotoCreateSerializer
        return RepairPhotoSerializer

    def get_queryset(self):
        return RepairPhoto.objects.filter(is_published=True).order_by("-created_at", "-id")

    def create(self, request, *args, **kwargs):
        serializer = RepairPhotoCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        uploaded_file = serializer.validated_data.get("image")
        storage_path = ""
        image_url = serializer.validated_data.get("image_url", "")

        if uploaded_file is not None:
            try:
                image_url, storage_path = upload_repair_photo(uploaded_file)
            except InvalidImageError as exc:
                return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)
            except StorageConfigurationError as exc:
                return Response(
                    {"detail": str(exc)},
                    status=status.HTTP_503_SERVICE_UNAVAILABLE,
                )
            except StorageUploadError as exc:
                return Response({"detail": str(exc)}, status=status.HTTP_502_BAD_GATEWAY)

        photo = RepairPhoto.objects.create(
            title=serializer.validated_data["title"],
            vehicle_label=serializer.validated_data.get("vehicle_label", ""),
            borough=serializer.validated_data.get("borough", ""),
            service_name=serializer.validated_data.get("service_name", ""),
            caption=serializer.validated_data.get("caption", ""),
            image_url=image_url,
            storage_path=storage_path,
            is_published=serializer.validated_data.get("is_published", True),
            uploaded_by=request.user,
        )
        return Response(RepairPhotoSerializer(photo).data, status=status.HTTP_201_CREATED)


class RepairPhotoManageListView(generics.ListAPIView):
    serializer_class = RepairPhotoSerializer
    permission_classes = [IsAuthenticated, IsMechanic]

    def get_queryset(self):
        return RepairPhoto.objects.all().order_by("-created_at", "-id")


class RepairPhotoDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = RepairPhoto.objects.all()
    permission_classes = [IsAuthenticated, IsMechanic]
    http_method_names = ["get", "patch", "delete", "head", "options"]

    def get_serializer_class(self):
        if self.request.method == "PATCH":
            return RepairPhotoUpdateSerializer
        return RepairPhotoSerializer

    def patch(self, request, *args, **kwargs):
        instance = self.get_object()
        serializer = RepairPhotoUpdateSerializer(instance, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        updated = serializer.save()
        return Response(RepairPhotoSerializer(updated).data, status=status.HTTP_200_OK)

    def perform_destroy(self, instance):
        storage_path = instance.storage_path
        instance.delete()
        if storage_path:
            delete_repair_photo(storage_path)
