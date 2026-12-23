#!/bin/sh
set -e

createdb --username "$POSTGRES_USER" --owner "$POSTGRES_USER" vidadent_pruebas
