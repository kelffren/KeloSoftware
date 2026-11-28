# KELO Inbox en KeloSoftware

Origen publicado: revisión `bdec1c8bd4af961befbaf44c04ee8034b9865ef7` del proyecto Lovable KELO WhatsApp Inbox. Aplicación: https://kelo-conversa-clara.lovable.app. La carpeta contiene la aplicación de una cuenta y sus migraciones. El piloto Seller Zero de la raíz conserva su propio backend y admite varias conexiones. Sus datos y configuraciones son independientes.

Este directorio es una importación revisable. Mientras Lovable aloje la versión activa, documentar la revisión de origen y llevar cada cambio a KeloSoftware mediante un PR. Un merge en GitHub por sí solo no publica en Lovable. Evitar editar el mismo módulo en los dos lugares a la vez. No registrar dos callbacks para la misma prueba.

La exportación excluye el archivo de entorno y el favicon binario. Para una instalación independiente, configurar las variables de Supabase que consumen los clientes de src/integrations/supabase. El correo privado del propietario se configura como KELO_OWNER_EMAIL en el servidor y como parámetro de base de datos kelo.owner_email con el mismo valor (ALTER DATABASE ... SET, con una nueva conexión). El acceso requiere un propietario verificado. No ejecutar estas migraciones sobre la base de producción existente. La importación no contiene credenciales de Meta ni datos de clientes.
