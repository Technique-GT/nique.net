#!/usr/bin/bash
mongodump --uri="mongodb://mongodb:27017" --db=nique_dev --out="localDatabase/data"