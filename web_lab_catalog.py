"""BCEECE6211 practice catalog. No database migration or existing marks changes."""
import json, re

SECTIONS={'nodejs':'Node.js','sql':'SQL','web':'Web Components'}
CATALOG={
1:('nodejs','Simple HTTP server','Create an HTTP server on port 3000 that responds Hello, World!',{'app.js':"const http = require('http');\nhttp.createServer((req, res) => {\n  res.end('Hello, World!');\n}).listen(3000);\n"},['/']),
2:('nodejs','Calculator module','Export addition and subtraction in calculator.js; import it in app.js and log addition.',{'app.js':"const calculator = require('./calculator');\nconsole.log(calculator.add(10, 5));\n",'calculator.js':"exports.add = (a, b) => a + b;\nexports.subtract = (a, b) => a - b;\n"},[]),
3:('nodejs','Read and write files','Read input.txt and write its content into output.txt.',{'app.js':"const fs = require('fs');\nconst data = fs.readFileSync('input.txt', 'utf8');\nfs.writeFileSync('output.txt', data);\nconsole.log('File copied');\n",'input.txt':'Advanced Web Technology Lab\nHello from input.txt!\n'},[]),
4:('nodejs','GET request to JSONPlaceholder','Fetch https://jsonplaceholder.typicode.com/todos/1 and log the result. The runner retrieves this fixed endpoint through a controlled bridge.',{'app.js':"async function main() {\n  const response = await fetch('https://jsonplaceholder.typicode.com/todos/1');\n  if (!response.ok) throw new Error('HTTP ' + response.status);\n  console.log(await response.json());\n}\nmain().catch(e => { console.error(e); process.exitCode = 1; });\n"},[]),
5:('nodejs','Express API with two routes','Create an Express API with two routes. This example uses / and /students, on port 3000.',{'app.js':"const express = require('express');\nconst app = express();\napp.get('/', (req, res) => res.send('Welcome'));\napp.get('/students', (req, res) => res.json([{id: 1, name: 'Aman'}]));\napp.listen(3000);\n"},['/','/students']),
6:('sql','Student tables: JOIN, sort, filter and aggregate','Use the supplied Students and Departments tables. Write JOIN, ORDER BY, WHERE, GROUP BY, COUNT, SUM and AVG queries. End each statement with a semicolon.',{'queries.sql':"SELECT s.name, d.name AS department FROM Students s JOIN Departments d ON s.department_id=d.id;\nSELECT * FROM Students ORDER BY marks DESC;\nSELECT * FROM Students WHERE marks >= 70;\nSELECT department_id, COUNT(*) AS total, SUM(marks) AS sum_marks, AVG(marks) AS avg_marks FROM Students GROUP BY department_id;\n"},[]),
7:('web','Looping Over Data','Loop over student records and display them.',{'index.html':"<h2>Students</h2><ul id='list'></ul>\n<script>\nconst students = ['Aman','Neha','Ravi'];\nfor (const name of students) {\n  const li = document.createElement('li'); li.textContent = name;\n  document.querySelector('#list').append(li);\n}\n</script>"},[]),
8:('web','Formatting Data for Display','Format raw numbers and dates for display.',{'index.html':"<h2>Formatted data</h2><p id='result'></p>\n<script>\nconst marks = 83.456;\nconst date = new Date(2026, 0, 15);\ndocument.querySelector('#result').textContent = `Marks: ${marks.toFixed(2)} | Date: ${date.toLocaleDateString('en-IN')}`;\n</script>"},[]),
9:('web','More Reusable Components','Create and reuse a student-card component.',{'index.html':"<student-card name='Aman'></student-card>\n<student-card name='Neha'></student-card>\n<script>\nclass StudentCard extends HTMLElement {\n  connectedCallback() {\n    this.style.display = 'block';\n    this.textContent = 'Student: ' + this.getAttribute('name');\n  }\n}\ncustomElements.define('student-card', StudentCard);\n</script>"},[]),
10:('web','Responding to an Event','Respond to a button click and update the display.',{'index.html':"<button id='increment'>Increment</button> <span id='count'>0</span>\n<script>\nlet count = 0;\ndocument.querySelector('#increment').addEventListener('click', () => {\n  document.querySelector('#count').textContent = ++count;\n});\n</script>"},[]),
11:('web','Create a Form to Edit Your Data','Edit a student name using a form and update the displayed record.',{'index.html':"<form id='edit'><label>Name <input id='name' value='Aman' required></label> <button>Save</button></form>\n<p id='result'>Aman</p>\n<script>\ndocument.querySelector('#edit').addEventListener('submit', e => {\n  e.preventDefault();\n  document.querySelector('#result').textContent = document.querySelector('#name').value;\n});\n</script>"},[]),
12:('web','Communicating from Child to Parent Component','Dispatch a custom event from a child component and handle it in the parent.',{'index.html':"<div id='parent'><student-child></student-child><p id='message'></p></div>\n<script>\nclass StudentChild extends HTMLElement {\n  connectedCallback() {\n    const button = document.createElement('button'); button.textContent = 'Send to parent';\n    button.onclick = () => this.dispatchEvent(new CustomEvent('student-message', {detail: 'Hello from child', bubbles: true}));\n    this.append(button);\n  }\n}\ncustomElements.define('student-child', StudentChild);\ndocument.querySelector('#parent').addEventListener('student-message', e => {\n  document.querySelector('#message').textContent = e.detail;\n});\n</script>"},[]),
}

def catalog_for(section):
    return [{'number':n,'title':v[1],'description':v[2],'files':v[3]} for n,v in CATALOG.items() if v[0]==section]

# Flat project files only: reject paths, reserved names and ambiguous names.
FILE_EXTENSIONS = {'nodejs': {'js','cjs','mjs','json','txt','csv','html','css'}, 'sql': {'sql'}, 'web': {'html','js','css'}}
ENTRY_EXTENSIONS = {'nodejs': {'js','cjs','mjs'}, 'sql': {'sql'}, 'web': {'html'}}
RESERVED = re.compile(r'^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])$', re.I)

def valid_filename(name, section):
    return (isinstance(name,str) and len(name)<=80 and
            bool(re.fullmatch(r'[A-Za-z0-9_][A-Za-z0-9_.-]*\.[A-Za-z0-9]+',name)) and
            not RESERVED.fullmatch(name.split('.')[0]) and
            name.rsplit('.',1)[1].lower() in FILE_EXTENSIONS[section])

def validate_project(source, section):
    if section not in ('nodejs','sql'): raise ValueError('Unsupported server lab.')
    if not isinstance(source,str) or len(source.encode('utf-8'))>50000: raise ValueError('Project exceeds 50 KB.')
    try: project=json.loads(source)
    except (ValueError,TypeError): raise ValueError('Invalid project.')
    if not isinstance(project,dict) or set(project) not in ({'experiment','files'}, {'experiment','files','entry'}): raise ValueError('Invalid project fields.')
    n=project['experiment']; files=project['files']
    if type(n) is not int or not ((n==0 and section=='nodejs') or (n in CATALOG and CATALOG[n][0]==section)): raise ValueError('Invalid experiment for this language.')
    if not isinstance(files,dict) or not 1<=len(files)<=20: raise ValueError('Use between 1 and 20 project files.')
    if any(not valid_filename(name,section) for name in files) or len({name.lower() for name in files})!=len(files): raise ValueError('Invalid or duplicate filename.')
    if any(not isinstance(v,str) or '\x00' in v for v in files.values()) or not any(v.strip() for v in files.values()): raise ValueError('Invalid or empty source files.')
    default='app.js' if section=='nodejs' else 'queries.sql'
    entry=project.get('entry',default)
    if not isinstance(entry,str) or entry not in files or entry.rsplit('.',1)[1].lower() not in ENTRY_EXTENSIONS[section]: raise ValueError('Choose a valid entry file.')
    if not files[entry].strip(): raise ValueError('The entry file is empty.')
    return {'experiment':n,'files':files,'entry':entry}
