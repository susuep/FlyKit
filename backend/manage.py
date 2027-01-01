#!/usr/bin/env python
"""Django's command-line utility for administrative tasks."""
import os
import sys


def main():
    """Run administrative tasks."""
    os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
    try:
        from django.core.management import execute_from_command_line
    except ImportError as exc:
        raise ImportError(
            "Couldn't import Django. Are you sure it's installed and "
            "available on your PYTHONPATH environment variable? Did you "
            "forget to activate a virtual environment?"
        ) from exc
    execute_from_command_line(sys.argv)
    # date de mise à jour affichée sur le site (si l'import a réussi)
    cles = {'importer_pays': ['infos', 'visas'], 'importer_prises': ['infos'],
            'importer_vaccins': ['vaccins'], 'importer_numeros': ['numeros']}
    if len(sys.argv) > 1 and sys.argv[1] in cles:
        from api.comptes_donnees import noter_maj
        # un import qui ne fait qu'ajouter les données manquantes ne change pas la date
        def a_jour(cle):
            if cle in ('vaccins', 'numeros'):
                return '--remplacer' in sys.argv
            if cle == 'infos' and sys.argv[1] == 'importer_pays':
                return '--maj' in sys.argv
            return True

        for cle in filter(a_jour, cles[sys.argv[1]]):
            noter_maj(cle)


if __name__ == '__main__':
    main()
