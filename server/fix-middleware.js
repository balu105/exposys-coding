import fs from 'fs';
import path from 'path';

const routesDir = 'd:/EXPOSYS CODING/server/routes';

const files = fs.readdirSync(routesDir);

files.forEach(file => {
  const filePath = path.join(routesDir, file);
  if (fs.statSync(filePath).isFile() && file.endsWith('.js')) {
    let content = fs.readFileSync(filePath, 'utf8');
    
    // Replace imports
    content = content.replace(/import\s*\{\s*([^}]*)\s*\}\s*from\s*['"]\.\.\/middlewares\/auth\.js['"]/g, (match, p1) => {
      let imports = p1.split(',').map(i => i.trim());
      let newImports = [];
      if (imports.includes('protect') || imports.includes('authenticate')) newImports.push('authenticate');
      if (imports.includes('protectAdmin') || imports.includes('authorize')) newImports.push('authorize');
      return `import { ${newImports.join(', ')} } from '../middlewares/auth.js'`;
    });

    // Replace usages
    content = content.replace(/\bprotect\b/g, 'authenticate');
    content = content.replace(/\bprotectAdmin\b/g, "authorize('admin')");
    
    fs.writeFileSync(filePath, content);
    console.log(`Updated ${file}`);
  }
});
