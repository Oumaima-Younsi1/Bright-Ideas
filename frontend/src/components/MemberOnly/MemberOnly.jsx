import { isLoggedIn } from '../../services/authService';

// Affiche son contenu seulement si l'utilisateur est connecté.
// Sinon affiche "fallback" (rien par défaut).
function MemberOnly({ children, fallback = null }) {
  return isLoggedIn() ? children : fallback;
}

export default MemberOnly;