#!/bin/sh
# Nightly backup of the shop: a MongoDB dump and the uploaded images.
# Keeps 14 days in $BACKUP_DIR. Copy that folder off the server too.
set -eu

SECRETS=${WCRAFT_SECRETS:-/srv/wcraft/secrets}
BACKUP_DIR=${WCRAFT_BACKUPS:-/srv/wcraft/backups}
DAY=$(date +%F)
umask 077
mkdir -p "$BACKUP_DIR"

# Database: mongodump from a throwaway container, reading mongo_uri from the env file
docker run --rm --network bridge --env-file "$SECRETS/backend.env" docker.io/library/mongo:8 \
  sh -c 'mongodump --uri "$mongo_uri" --archive --gzip --quiet' > "$BACKUP_DIR/db-$DAY.archive.gz.part"
mv "$BACKUP_DIR/db-$DAY.archive.gz.part" "$BACKUP_DIR/db-$DAY.archive.gz"

# Uploaded images, from the compose volume
docker run --rm -v wcraft_uploads:/uploads:ro docker.io/library/alpine:3 tar -C /uploads -czf - . > "$BACKUP_DIR/uploads-$DAY.tar.gz.part"
mv "$BACKUP_DIR/uploads-$DAY.tar.gz.part" "$BACKUP_DIR/uploads-$DAY.tar.gz"

find "$BACKUP_DIR" -maxdepth 1 -type f \( -name 'db-*' -o -name 'uploads-*' \) -mtime +14 -delete
echo "Backup done: $BACKUP_DIR/db-$DAY.archive.gz, $BACKUP_DIR/uploads-$DAY.tar.gz"
