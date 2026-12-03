from django.db import migrations, models
class Migration(migrations.Migration):
    initial = True
    dependencies = []
    operations = [migrations.CreateModel(name='Clasificacion', fields=[('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')), ('tipo', models.CharField(choices=[(x,x) for x in ('lancha','rapido','ferry','otro')], max_length=20)), ('confianza', models.FloatField()), ('origen', models.CharField(choices=[('web','Web'),('android','Android')], max_length=10)), ('creado', models.DateTimeField(auto_now_add=True))], options={'ordering':['-creado']})]
