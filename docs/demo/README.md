# Demo Ralphex Tool
I want to use Ralphex to create a demo project.
I want to use Ralphex with ZeroConfig or minimal configuration to check it features, If it works with ZeroConfig or minimal configuration then It takes benefits when I customize it. I want to check how it works Out of the box. Only MCP I used is Chrome DevTools MCP.

# Steps

## Install Ralphex and Check Requirements

### Install Ralphex
https://github.com/umputun/ralphex

### Check Requirements

- Claude Code
- Chrome DevTools MCP (Optional, but recommended for testing)
  https://github.com/ChromeDevTools/chrome-devtools-mcp
- Codex for second opinion review (Optional)

## Init Project
```
mkdir demo
cd demo
echo "# Demo Project" > README.md
git init -b main
git add .
git commit -m "Initial commit"
```

## Project Specification

I use ChatGPT to generate SPEC.md
My Prompt: [Init Inerwier Prompt.md]

Copy result to SPEC.md

Use prompt to generate tasks: [Init Plan Prompt.md]
Copy result to ./docs/plans/001-init.md

## Run Ralphex
Everyone is ready to run Ralphex
```
ralphex
```

Relax and look to the output of Ralphex: [output-001-init.txt](output-001-init.txt).

## Results

You can see the output of Ralphex: [output-001-init.txt](output-001-init.txt).
Review Output: [review-001-init.txt](review-001-init.txt)
And ScreenShot: [screenshot001.png](screenshot001.png)
