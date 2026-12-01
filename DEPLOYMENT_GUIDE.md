# Deployment Guide - OpenAI Document Analysis Platform

## Prerequisites

1. **OpenAI API Project**
   - Create a project API key with permission to use the Responses API.

2. **Vercel Account**
   - Sign up at [vercel.com](https://vercel.com)
   - Install Vercel CLI: `npm i -g vercel`

## Environment Variables

You need to configure the following environment variables in Vercel:

### Required Variables

| Variable | Description | Example |
|----------|-------------|---------|
| `OPENAI_API_KEY` | OpenAI project API secret key | `sk-...` |
| `AUTH_USERNAME` | Username for signing into the app | `your-username` |
| `AUTH_PASSWORD` | Password for signing into the app | `your-password` |

Set `OPENAI_MODEL` to choose a different model. It defaults to `gpt-6-luna`.

### Setting Environment Variables in Vercel

#### Option 1: Via Vercel Dashboard
1. Go to your project settings
2. Navigate to "Environment Variables"
3. Add each variable with its value
4. Set the environment to "Production", "Preview", and "Development"

#### Option 2: Via Vercel CLI
```bash
vercel env add OPENAI_API_KEY
vercel env add AUTH_USERNAME
vercel env add AUTH_PASSWORD
```

## Local Development

1. **Install Dependencies**
   ```bash
   npm ci
   ```

2. **Configure `.env` in the project directory**

   Set `OPENAI_API_KEY` to your OpenAI project API secret key. Set `AUTH_USERNAME` and `AUTH_PASSWORD` to the credentials you want to use to sign into this app. In `.env`, escape any literal `$` in the password as `\$`.

3. **Run Development Server**
   ```bash
   npm run dev
   ```

4. **Access Application**
   - Open [http://localhost:3000/utils](http://localhost:3000/utils).
   - Sign in with `AUTH_USERNAME` and `AUTH_PASSWORD`.

## Deployment to Vercel

### Method 1: Git Integration (Recommended)

1. **Push to GitHub**
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git remote add origin https://github.com/yourusername/bedrock-chat.git
   git push -u origin main
   ```

2. **Import to Vercel**
   - Go to [vercel.com/new](https://vercel.com/new)
   - Import your repository
   - Configure environment variables
   - Click "Deploy"

### Method 2: Vercel CLI

1. **Login to Vercel**
   ```bash
   vercel login
   ```

2. **Deploy**
   ```bash
   vercel --prod
   ```

3. **Set Environment Variables**
   Follow the prompts or use `vercel env add` commands

## Security Best Practices

1. **Generate a Strong App Password**
   ```bash
   # Linux/Mac
   openssl rand -base64 32
   
   # Or use a password manager to generate a random string
   ```

2. **Use Environment-Specific Credentials**
   - Use separate credentials for development, staging, and production.
   - Never commit `.env` files to version control

## Troubleshooting

### OpenAI Rejects the Request

- Check `OPENAI_API_KEY` and confirm the project permits the selected model.
- Check the OpenAI API project quota if chat reports a usage limit.

### Login Fails

- Check `AUTH_USERNAME` and `AUTH_PASSWORD` and restart the local server after editing `.env`.
