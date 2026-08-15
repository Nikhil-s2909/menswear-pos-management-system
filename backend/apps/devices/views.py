from rest_framework import viewsets, permissions, status
from rest_framework.decorators import api_view, permission_classes, action
from rest_framework.response import Response
from .models import Device
from .serializers import DeviceSerializer
from accounts.permissions import IsAdminUserRole

class DeviceViewSet(viewsets.ModelViewSet):
    queryset = Device.objects.all().order_by('-last_active')
    serializer_class = DeviceSerializer
    permission_classes = [IsAdminUserRole]

    @action(detail=True, methods=['post'])
    def approve(self, request, pk=None):
        device = self.get_object()
        device.status = Device.Status.APPROVED
        device.save()
        return Response({'status': 'approved', 'device': DeviceSerializer(device).data})

    @action(detail=True, methods=['post'])
    def disable(self, request, pk=None):
        device = self.get_object()
        device.status = Device.Status.DISABLED
        device.save()
        return Response({'status': 'disabled', 'device': DeviceSerializer(device).data})

@api_view(['POST'])
@permission_classes([permissions.AllowAny])
def register_or_ping_device(request):
    device_id = request.data.get('device_id') or request.headers.get('X-Device-ID')
    if not device_id:
        return Response({'error': 'Device ID is required'}, status=status.HTTP_400_BAD_REQUEST)

    ip_address = request.META.get('REMOTE_ADDR')
    user_agent = request.META.get('HTTP_USER_AGENT', '')
    name = request.data.get('name', 'Unnamed Local Device')
    device_type = request.data.get('device_type', Device.DeviceType.BILLING_PC)

    device, created = Device.objects.get_or_create(
        device_id=device_id,
        defaults={
            'name': name,
            'device_type': device_type,
            'ip_address': ip_address,
            'user_agent': user_agent,
            'status': Device.Status.APPROVED # Local network default auto-trusts or can set to PENDING
        }
    )

    if not created:
        device.ip_address = ip_address
        device.user_agent = user_agent
        if request.user.is_authenticated:
            device.user = request.user
        device.save()

    return Response(DeviceSerializer(device).data)
