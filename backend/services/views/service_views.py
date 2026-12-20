from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status

from ..models import Service
from ..serializers.service_serializer import ServiceSerializer


class ServiceListView(APIView):

    def get(self, request):
        services = Service.objects.filter(is_active=True)

        serializer = ServiceSerializer(services, many=True)

        return Response(
            serializer.data,
            status=status.HTTP_200_OK
        )