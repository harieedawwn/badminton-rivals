// Auto-load every file in src/plugins. Deleting a plugin file leaves the game working.
import.meta.glob('../plugins/*.js', { eager: true });
