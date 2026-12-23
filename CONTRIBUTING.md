# Contributing

Thanks for your interest in `ygg-wood`!

This is a personal project that I build for myself, on my own timeline. Issues and pull requests are welcome, but I may take a while to answer, or say no.

## Issues

For a wrong plan, say which project, the sizes you set, and which board, cut or step is off.

## Pull requests

1. **Open an issue first** for anything large.
2. **One thing per pull request.**
3. **Sizes are in inches.**
4. **Work it out from the model.** The cut list, plywood layout, shopping list and steps all follow from the boards, so fix the model and not the list.
5. **Add a test** when you change the engine.

## Checks

```bash
npm run typecheck
npm test        # boards don't collide, and they fit on the sheets
```

The app needs [ygg-ui](https://github.com/mozabes/ygg-ui) built at `../ygg-ui`.
