import type {PasswordHasher} from '../../application/ports/PasswordHasher.js';

export class BcryptPasswordHasher implements PasswordHasher {
    async hash(plain: string): Promise<string> {
        const bcrypt = await import('bcrypt');
        const saltRounds = 10;
        return bcrypt.hash(plain, saltRounds);
    }

    async compare(){}
}