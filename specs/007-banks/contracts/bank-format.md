# Contrato: formato de banco

Es el `BankSchema` del dominio (versión 1); esta feature no lo modifica.

```json
{
  "schemaVersion": 1,
  "id": "fiesta-multimedia",
  "title": "Fiesta multimedia",
  "description": "Audio, vídeo y retos. Medios propios dedicados al dominio público (CC0 1.0).",
  "categories": [
    {
      "id": "retos",
      "name": "Retos",
      "mode": "team",
      "questions": [
        {
          "type": "challenge",
          "points": 100,
          "prompt": "Imita a un animal",
          "kind": "imitation",
          "secret": "Un gato"
        }
      ]
    }
  ]
}
```

## Reglas

- Los valores (`points`) son libres pero únicos dentro de cada categoría.
- Los medios de archivo se escriben **relativos a la base**: `media/archivo.ext` (la app los resuelve con `BASE_URL`).
- Los bancos incluidos viven en `banks/<id>.json` (nombre de archivo = `id`), no usan YouTube, no referencian `prueba-*` y todos sus medios de archivo existen en `public/`.
- **Exportación** (guardar como banco): `{schemaVersion: 1, id: 'b-xxxxxxxx', title, description?, categories}`; sin equipos, filas ni ajustes. El nombre de archivo se deriva del título (`fileNameFor`, con respaldo `banco.json`).
- **Importación**: texto ≤ 2 MiB; JSON válido; `validateBank`. Si el objeto parece una partida (`rows` o `teams`) se explica.
