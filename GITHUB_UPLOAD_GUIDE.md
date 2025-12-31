# How to Upload Your Project to GitHub

## Option 1: Using GitHub Desktop (Easiest - Recommended)

### Step 1: Install GitHub Desktop
1. Download GitHub Desktop from: https://desktop.github.com/
2. Install and sign in with your GitHub account

### Step 2: Create Repository on GitHub
1. Go to https://github.com/new
2. Create a new repository:
   - Repository name: `web-final-project` (or any name you prefer)
   - Description: "E-Commerce Website - Final Project"
   - Choose Public or Private
   - **DO NOT** initialize with README, .gitignore, or license (we already have these)
   - Click "Create repository"

### Step 3: Publish with GitHub Desktop
1. Open GitHub Desktop
2. Click "File" → "Add Local Repository"
3. Click "Choose..." and select your project folder: `C:\Users\LENOVO\Desktop\web final project`
4. GitHub Desktop will detect it's not a git repository yet
5. Click "Publish repository"
6. Choose your GitHub account and the repository you just created
7. Click "Publish Repository"

## Option 2: Using Git Command Line

### Step 1: Install Git
1. Download Git from: https://git-scm.com/download/win
2. Install with default settings
3. Restart your terminal/PowerShell

### Step 2: Open Terminal in Project Folder
1. Navigate to your project folder
2. Right-click in the folder → "Git Bash Here" (or open PowerShell/Terminal)

### Step 3: Initialize Git and Push
Run these commands one by one:

```bash
# Initialize git repository
git init

# Add all files
git add .

# Create first commit
git commit -m "Initial commit: E-commerce website with luxury UI"

# Add your GitHub repository (replace YOUR_USERNAME with your GitHub username)
git remote add origin https://github.com/zaido-05/web-final-project.git

# Rename main branch (if needed)
git branch -M main

# Push to GitHub
git push -u origin main
```

### Step 4: Create Repository on GitHub First
Before running the commands above, create the repository on GitHub:
1. Go to https://github.com/new
2. Create repository (don't initialize with README)
3. Copy the repository URL
4. Use that URL in the `git remote add origin` command above

## Option 3: Using GitHub Web Interface

### Step 1: Create Repository
1. Go to https://github.com/new
2. Create a new repository
3. **DO** initialize with README (we'll replace it)

### Step 2: Upload Files
1. After creating the repository, click "uploading an existing file"
2. Drag and drop all your project files
3. Commit the changes

## Important Notes

- ✅ `.gitignore` file is already created to exclude unnecessary files
- ✅ `README.md` is already created with project documentation
- ⚠️ Make sure to replace `YOUR_USERNAME` with your actual GitHub username
- ⚠️ If you get authentication errors, you may need to set up a Personal Access Token

## Troubleshooting

### If Git is not recognized:
- Make sure Git is installed and added to PATH
- Restart your terminal after installation
- Try using GitHub Desktop instead

### If you get authentication errors:
1. Go to GitHub Settings → Developer settings → Personal access tokens
2. Generate a new token with `repo` permissions
3. Use the token as your password when pushing

### If repository already exists:
```bash
git remote set-url origin https://github.com/YOUR_USERNAME/web-final-project.git
git push -u origin main
```

## After Uploading

Your project will be available at:
`https://github.com/YOUR_USERNAME/web-final-project`

You can also enable GitHub Pages to host it live:
1. Go to repository Settings
2. Scroll to "Pages"
3. Select "main" branch and "/ (root)" folder
4. Your site will be live at: `https://YOUR_USERNAME.github.io/web-final-project`

