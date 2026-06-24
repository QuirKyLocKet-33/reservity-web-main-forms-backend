// Galería de avatares visuales para selección de perfil
// Puedes reemplazar estas imágenes por otras de tu preferencia
// Ejemplo: https://www.flaticon.com/free-icons/avatar o https://avatars.dicebear.com/

export const avatarList = Array.from(
  { length: 24 },
  (_, i) => `${import.meta.env.BASE_URL}avatars/persona${i + 1}.png`
);
