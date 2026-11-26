# Student Task Manager

A simple, responsive web app that helps college students organize their academic tasks. It uses only HTML, CSS and JavaScript. No backend, database or installation is needed.

## Features

- **Dashboard:** welcome message, total / completed / pending / overdue counts, progress bar, pending tasks by priority, overdue list and upcoming tasks
- **Add tasks:** title, description, subject, due date and priority
- **Manage tasks:** view, complete, edit and delete (with confirmation)
- **Filters:** All, Pending, Completed and Overdue
- **Search:** by task title or subject
- **Status labels:** overdue tasks are highlighted; High is red, Medium is amber, Low is green
- **Saved data:** tasks are kept in LocalStorage and remain after a refresh
- **Responsive:** sidebar on desktop, slide-in menu on mobile

## Project structure

```
student-task-manager/
├── index.html   Page structure and icons
├── style.css    Colours, layout and mobile design
├── script.js    App logic and LocalStorage
└── README.md    This guide
```

## Run it locally

### Option 1: Open the file (easiest)

1. Download the project and unzip it.
2. Keep all files in the same folder.
3. Double-click `index.html`. It opens in your browser.

### Option 2: VS Code Live Server

1. Open the folder in Visual Studio Code.
2. Install the **Live Server** extension.
3. Right-click `index.html` and choose **Open with Live Server**.

### Option 3: Python local server

1. Open a terminal inside the project folder.
2. Run `python -m http.server 8000` (on macOS or Linux, use `python3`).
3. Visit <http://localhost:8000>.
4. Press `Ctrl + C` to stop the server.

## How to use

1. Click **Add Task**, fill in the required fields (marked `*`) and click **Add Task**.
2. Open **My Tasks** to see your list.
3. Tick the checkbox to complete a task. Untick it to make it pending again.
4. Use the pencil button to edit and the bin button to delete.
5. Use the search box and filter buttons to find tasks.

## How it works

- All tasks are stored in a JavaScript array.
- After each change, the array is saved to LocalStorage as JSON and the screen is redrawn.
- A task is **overdue** when it is not completed and its due date is before today. A task due today is not overdue.
- Overdue tasks are still pending, so they also appear in the Pending filter and count.

## Good to know

- Data is stored only in the browser you use. It does not sync between devices.
- Each way of opening the app (file, Live Server, Python server) has its own separate saved data. Pick one and keep using it.
- Clearing browser data deletes your tasks. Private or incognito windows do not keep them.
- If you open the app as a file, moving or renaming the folder may hide previously saved tasks in some browsers.

## Reset all data

Open the browser's developer tools (`F12`), go to the **Console** and run:

```js
localStorage.removeItem("studentTaskManager.tasks");
location.reload();
```
