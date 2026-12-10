# Run My Day

Run My Day is an audio-guided assistant that runs your whole day from your calendar. It guides each move from task to task and from appointment to appointment, at the level of detail you choose. [docs/product-vision.md](docs/product-vision.md) describes the product.

The repository does not have the client or the server yet. It has the workspace, the checks that every change runs, and the product documents.

## Set up

1. Install Node.js 24.
2. Download the repository and install the packages:

   ```sh
   git clone https://github.com/adam-edison/run-my-day-app.git
   cd run-my-day-app
   npm install
   ```

## Check the code

Run the formatting check, lint, the type check, the unused code check, the duplicate code check, the secret scan, and every unit and boundary test:

```sh
npm run check
```
