## Testing

vis-core uses **Jest** and **React Testing Library** for unit and component tests.

| Command | Description |
|---|---|
| `npm test` | Run all tests once |
| `npm run test:watch` | Run tests in watch mode |
| `npm test -- --coverage` | Run with coverage report |

For full details see [Testing Documentation](./packages/vis-core/docs/Testing%20Documentation.md).

## App Version Dashboard

Track vis-core adoption across consuming applications in [APP_VERSIONS.md](./APP_VERSIONS.md).

To regenerate locally:

```bash
node scripts/generate-app-dashboard.mjs
```

Configure tracked repositories and branches in [config/applications.json](./config/applications.json).

## TODO Create Contributing file

## Maintainers

 - Mangai Ramakrishnan (Mangaiy) - Senior Developer @ Transport for the North
 - Alistair Brereton-Halls (brereh) - Principal Consultant @ Systra
 - Nicholas Jackson (NicholasAJackson7) - Assistant Analyst @ Transport for the North

 ## Support
- Contact vis@transportforthenorth.com
