## Testing

vis-core uses **Jest** and **React Testing Library** for unit and component tests.

| Command | Description |
|---|---|
| `npm test` | Run all tests once |
| `npm run test:watch` | Run tests in watch mode |
| `npm test -- --coverage` | Run with coverage report |

For full details see [Testing Documentation](./packages/vis-core/docs/Testing%20Documentation.md).

## Local showcase app

A local showcase app now exists in [`apps/showcase`](./apps/showcase/README.md) to demonstrate multiple `vis-core` features/page types from inside this repository.

Quick start from repo root:

```powershell
npm --prefix packages\vis-core install
npm --prefix apps\showcase install
Copy-Item apps\showcase\.env.example apps\showcase\.env.local
npm --prefix packages\vis-core run showcase:dev:with-core-watch
```

See full setup and runtime notes in [`apps/showcase/README.md`](./apps/showcase/README.md).

## TODO Create Contributing file

## Maintainers

 - Mangai Ramakrishnan (Mangaiy) - Senior Developer @ Transport for the North
 - Alistair Brereton-Halls (brereh) - Principal Consultant @ Systra
 - Nicholas Jackson (NicholasAJackson7) - Assistant Analyst @ Transport for the North

 ## Support
- Contact vis@transportforthenorth.com
