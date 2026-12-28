import type { UserRepository } from '../ports/UserRepository.js';
import type { PasswordHasher } from '../ports/PasswordHasher.js';
import {randomUUID} from 'node:crypto';
import {AppError} from '../../domain/errors/AppError.js'
import type {User} from '../../domain/entities/user.js'

export interface CreateUserInput {
    email: string;
    password: string;
    name: string;
}

export function createUser(userRepository: UserRepository, passwordHasher: PasswordHasher) {
    return async (input: CreateUserInput):Promise<User>=>{
        const existing = await userRepository.findByEmail(input.email);
        if(existing!==null){
            throw new AppError(409, 'USER_ALREADY_EXISTS','The user already exists in the system')
        }
        const user:User = {id: randomUUID(), email: input.email, name: input.name};
        const passwordHash = await passwordHasher.hash(input.password);
        await userRepository.create(user, passwordHash);
        return user;
    }
}