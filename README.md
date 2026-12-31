# Company Search – FileSure AI Builder Intern Assignment

A web-based company search application built with **React, Vite, JavaScript, Fuse.js, and PapaParse**. The project is designed to make it easier to search and explore company records from a CSV dataset.

## Live Demo

[Open Company Search Application](https://company-seach-project-d1wfau671-abc-5d9f.vercel.app/)

## GitHub Repository

[View Source Code](https://github.com/Kratika564/Company-Seach-Project)

## Project Overview

The application works with a dataset of 600 Indian company records stored in `data/companies.csv`.

The dataset contains information such as:

- Company Identification Number (CIN)
- Company name
- Previous company name
- State
- Date of incorporation
- Company status
- Paid-up capital

The goal is to make company information easier to find without manually searching through a large CSV file.

## Technology Stack

| Technology | Purpose |
|---|---|
| React | Building the user interface |
| Vite | Development server and build tool |
| JavaScript | Application logic |
| Fuse.js | Fuzzy text search |
| PapaParse | Reading and parsing CSV data |
| Vitest | Unit testing |
| React Testing Library | Component testing |

## Project Architecture

The application follows a client-side architecture.

1. The company dataset is stored in `data/companies.csv`.
2. PapaParse is used to read and parse the CSV data.
3. React manages the application interface and user interactions.
4. Fuse.js supports fuzzy text matching.
5. Search and filtering logic runs in the browser.

The CSV is imported using Vite's `?raw` import. This keeps the original dataset in one place and avoids maintaining a duplicate copy.

A separate backend or database is not required for this dataset size and application scope.

## Project Structure

```text
Company-Seach-Project/
│
├── ai-chats/              # AI-assisted development conversations
├── data/
│   └── companies.csv      # Company dataset
│
├── src/
│   ├── components/        # Reusable UI components
│   ├── hooks/             # Reusable React hooks
│   ├── utils/             # Data parsing and search logic
│   ├── App.jsx
│   ├── main.jsx
│   └── index.css
│
├── index.html
├── package.json
├── package-lock.json
├── vite.config.js
└── README.md
```

## Getting Started

### Prerequisites

- Node.js
- npm
- Git

### Installation

Clone the repository:

```bash
git clone https://github.com/Kratika564/Company-Seach-Project.git
```

Move into the project directory:

```bash
cd Company-Seach-Project
```

Install dependencies:

```bash
npm install
```

### Run the Application

```bash
npm run dev
```

Open the local URL shown in your terminal.

## Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Starts the development server |
| `npm run build` | Creates a production build |
| `npm run preview` | Previews the production build |
| `npm test` | Runs tests |
| `npm run test:watch` | Runs tests in watch mode |

## AI-Assisted Development

AI tools were used during development to support planning, implementation, and problem-solving.

The development process involved:

- Reviewing the assignment requirements and dataset before implementation.
- Evaluating the suggested architecture instead of accepting the first AI recommendation.
- Choosing a React-based client-side architecture for the size and requirements of the dataset.
- Breaking the work into smaller implementation steps.
- Reviewing AI-generated code and checking the application through testing.

Original AI conversation records are maintained in the `ai-chats/` directory.

## Future Improvements

- Improve search relevance and ranking.
- Add more advanced filtering and sorting.
- Improve accessibility and keyboard navigation.
- Add further automated test coverage.

## Author

**Kratika**

Built as part of the FileSure AI Builder Intern assignment.
