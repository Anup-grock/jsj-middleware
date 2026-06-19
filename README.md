# JSJ Middleware

Node.js middleware project built using Express.js.

## Features
- Customer search from XML data
- Invoice synchronization
- Local queue when cloud is unavailable
- Automatic retry mechanism
- REST APIs

## Routes

GET /
- Home route

GET /test
- Test route

GET /local/customer-search?phone=XXXXXXXXXX
- Search customer

POST /local/sync-invoice
- Sync invoice data

## Run Project

npm install

node server.js

Server runs on:
http://localhost:3000
