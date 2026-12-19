#!/usr/bin/bash
set -euo pipefail

read -r -p 'This will drop existing nique_dev collections from the backup and restore them. Continue? [y/N] ' confirmation
if [[ "$confirmation" != "y" && "$confirmation" != "Y" ]]; then
    printf 'Restore cancelled.\n'
    exit 0
fi

mongorestore --drop --uri="mongodb://mongodb:27017" --db=nique_dev "localDatabase/data/nique_dev"