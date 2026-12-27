# Contributing to SiliconLab

Follow the [local setup](README.md) and read [SECURITY.md](SECURITY.md). Work on a focused branch from main. Keep the simulator local and avoid adding a host fallback.

1. Reproduce the issue or describe the circuit behavior you want to support.
2. Add a regression test in tests/. Use real Icarus runs for simulator changes. For new circuits include expected outputs or timing checks.
3. Run `npm test`, `npm run build` and `python -m pytest -q`. Rebuild the runner after changing its files. Check both themes and a narrow viewport for UI changes.
4. Submit a pull request describing the behavior, tests, limitations and any licensing or security implications. Include screenshots for visual changes.

Use Prettier for frontend files and Black for Python. Keep generated dependencies, local environments and simulation outputs out of Git. Contributions must be compatible with the MIT license.

## Report a bug

Search [existing issues](https://github.com/RajputDhruv444/siliconlab/issues) and use the [bug form](https://github.com/RajputDhruv444/siliconlab/issues/new?template=bug.yml). Include your version from **About**, operating system, installation method, browser, Docker version, reproduction steps and expected and actual behavior. For signal errors, identify the timestamp and expected bit pattern. Use the smallest shareable example. Remove private HDL, credentials and identifying paths from logs. Follow [SECURITY.md](SECURITY.md) for sensitive reports.

## Request a feature

Use the [feature form](https://github.com/RajputDhruv444/siliconlab/issues/new?template=feature.yml). Describe what you are building, the current obstacle, one example of how the improvement should work and any workarounds you tried. Discuss major changes in an issue before starting a large implementation.
