import os
import shutil
from datetime import datetime
from django.conf import settings
from django.http import FileResponse
from rest_framework import viewsets, permissions, status
from rest_framework.decorators import api_view, permission_classes, parser_classes
from rest_framework.parsers import MultiPartParser, FormParser
from rest_framework.response import Response
from .models import ShopSettings
from .serializers import ShopSettingsSerializer
from accounts.permissions import IsAdminUserRole

class ShopSettingsViewSet(viewsets.ModelViewSet):
    queryset = ShopSettings.objects.all()
    serializer_class = ShopSettingsSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_object(self):
        return ShopSettings.get_settings()

    def list(self, request, *args, **kwargs):
        settings_obj = self.get_object()
        return Response(ShopSettingsSerializer(settings_obj).data)

@api_view(['GET'])
@permission_classes([IsAdminUserRole])
def backup_database(request):
    db_path = settings.DATABASES['default']['NAME']
    if not os.path.exists(db_path):
        return Response({'error': 'Database file not found'}, status=status.HTTP_404_NOT_FOUND)

    timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
    backup_filename = f"menswear_backup_{timestamp}.sqlite3"

    backup_dir = os.path.join(settings.BASE_DIR, 'backups')
    os.makedirs(backup_dir, exist_ok=True)
    backup_file_path = os.path.join(backup_dir, backup_filename)

    shutil.copy2(db_path, backup_file_path)

    response = FileResponse(open(backup_file_path, 'rb'), content_type='application/x-sqlite3')
    response['Content-Disposition'] = f'attachment; filename="{backup_filename}"'
    return response

@api_view(['POST'])
@permission_classes([IsAdminUserRole])
@parser_classes([MultiPartParser, FormParser])
def restore_database(request):
    file_obj = request.FILES.get('backup_file')
    if not file_obj:
        return Response({'error': 'No backup file provided'}, status=status.HTTP_400_BAD_REQUEST)

    if not file_obj.name.endswith('.sqlite3'):
        return Response({'error': 'Invalid file format. Please upload a .sqlite3 file'}, status=status.HTTP_400_BAD_REQUEST)

    db_path = settings.DATABASES['default']['NAME']
    
    # Save a safety backup before restoring
    safety_backup = f"{db_path}.pre_restore_bak"
    shutil.copy2(db_path, safety_backup)

    try:
        with open(db_path, 'wb+') as destination:
            for chunk in file_obj.chunks():
                destination.write(chunk)

        return Response({
            'message': 'Database restored successfully! Please refresh your session.',
            'safety_backup': safety_backup
        })
    except Exception as e:
        # Revert back from safety backup if failure occurs
        shutil.copy2(safety_backup, db_path)
        return Response({'error': f'Failed to restore database: {str(e)}'}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
