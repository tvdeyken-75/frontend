import PocketBase from 'pocketbase';

// Create a single PocketBase instance for the entire application
const pb = new PocketBase('http://100.112.18.130:8090');

export default pb;
