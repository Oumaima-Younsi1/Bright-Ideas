import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import styles from './Login.module.css';
import Header from '../../components/Header/Header';
import { logInProfile } from '../../services/ProfileStorage';
import { saveAdminSession } from '../../services/adminService';
import { saveSession } from '../../services/authService';
import PasswordInput from '../../components/PasswordInput/PasswordInput';

function Login() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  // Récupérer les valeurs saisies
  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  // Envoyer les informations au Backend
  const handleSubmit = async (e) => {
    e.preventDefault();

    setError('');
    setSuccess('');
    setLoading(true);

    try {
      const response = await fetch(
        'http://localhost:8080/api/auth/login',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            email: formData.email,
            password: formData.password
          })
        }
      );

      if (!response.ok) {
        const messageErreur = await response.text();

        throw new Error(
          messageErreur || 'Email ou mot de passe incorrect.'
        );
      }

      const data = await response.json();

      // Compte spécial de l'administrateur → espace admin
      if (data.role === 'ADMIN') {
        saveAdminSession({ email: data.email, token: data.token });
        navigate('/admin');
        return;
      }

      setSuccess('Connexion réussie !');
      logInProfile({ email: data.email, fullName: data.name, token: data.token });
      // Session lue par le Header, ProtectedRoute et le mode visiteur
      saveSession({ email: data.email, name: data.name, token: data.token });
      navigate('/acceuil');

    } catch (err) {
      setError(
        err.message === 'Failed to fetch'
          ? 'Impossible de contacter le serveur Backend.'
          : err.message
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.authContainer}>

      <Header />

      <div className={styles.loginCard}>

        <h2>connexion</h2>

        <p className={styles.subtitle}>
          Connectez-vous à votre compte Bright Ideas
        </p>

        {/* Message d'erreur */}
        {error && (
          <div className={`${styles.alert} ${styles.alertError}`}>
            {error}
          </div>
        )}

        {/* Message de succès */}
        {success && (
          <div className={`${styles.alert} ${styles.alertSuccess}`}>
            {success}
          </div>
        )}

        <form onSubmit={handleSubmit}>

          <div className={styles.formGroup}>
            <label htmlFor="email">Email</label>

            <input
              id="email"
              type="email"
              name="email"
              placeholder="Entrez votre email"
              value={formData.email}
              onChange={handleChange}
              required
            />
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="password">Mot de passe</label>

            <PasswordInput
              id="password"
              name="password"
              placeholder="Entrez votre mot de passe"
              value={formData.password}
              onChange={handleChange}
              required
            />
          </div>

          <div className={styles.forgotPassword}>
            <Link to="/forgot-password">
              Mot de passe oublié ?
            </Link>
          </div>

          <div className={styles.buttonGroup}>

            {/* Bouton Login */}
            <button
              type="submit"
              className={styles.submitBtn}
              disabled={loading}
            >
              {loading ? 'Connexion...' : 'connexion'}
            </button>

            {/* Bouton Créer un compte */}
            <Link
              to="/register"
              className={styles.registerBtn}
            >
              Créer un compte
            </Link>

            {/* Mode visiteur */}
            <Link
              to="/acceuil"
              className={styles.visitorLink}
            >
              Continuer en tant que visiteur
            </Link>

          </div>

        </form>

      </div>

    </div>
  );
}

export default Login;