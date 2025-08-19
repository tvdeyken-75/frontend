import PocketBase from 'pocketbase';

// PocketBase client configuration
const pb = new PocketBase('http://100.112.18.130:8090');
// const pb = new PocketBase('http://localhost:8090');


// Completely disable auto-cancellation globally
pb.autoCancellation = false;

// Override the send method to prevent auto-cancellation
const originalSend = pb.send;
pb.send = function(path, options = {}) {
  // Force disable auto-cancellation for all requests
  options.$autoCancel = false;
  options.requestKey = null; // Prevent request key generation
  
  return originalSend.call(this, path, options);
};

// Authentication management
const authStore = {
  _model: null,
  _token: '',
  _isValid: false,

  save(token, model) {
    this._token = token;
    this._model = model;
    this._isValid = !!token;

    // Persist to localStorage
    if (token) {
      try {
        localStorage.setItem('pb_auth', JSON.stringify({ token, model }));
      } catch (error) {
        console.error('Error saving auth to localStorage:', error);
      }
    } else {
      localStorage.removeItem('pb_auth');
    }
  },

  get token() {
    return this._token;
  },

  get model() {
    return this._model;
  },

  get isValid() {
    return this._isValid;
  },

  clear() {
    this._token = '';
    this._model = null;
    this._isValid = false;
    localStorage.removeItem('pb_auth');
  }
};

// Replace default authStore
pb.authStore = authStore;

// Try to load saved auth from localStorage on initialization
try {
  const savedAuth = localStorage.getItem('pb_auth');
  if (savedAuth) {
    const { token, model } = JSON.parse(savedAuth);
    pb.authStore.save(token, model);
  }
} catch (error) {
  console.error('Error loading saved auth:', error);
}

export default pb;
