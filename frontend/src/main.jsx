import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { Authenticator } from '@aws-amplify/ui-react';
import '@aws-amplify/ui-react/styles.css';
import { configureAmplify } from './config/amplify.js';
import { isCognitoConfigured } from './config/amplify.js';
import App from './App.jsx';
import './styles.css';

configureAmplify();

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      {isCognitoConfigured ? (
        <Authenticator loginMechanisms={['email']} signUpAttributes={['name']}>
          <App />
        </Authenticator>
      ) : (
        <App />
      )}
    </BrowserRouter>
  </React.StrictMode>
);
