'use strict';

const Boom = require('@hapi/boom');
const Jwt = require('@hapi/jwt');
const Bcrypt = require('bcrypt');
const { Service } = require('@hapipal/schmervice');

module.exports = class UserService extends Service {

    async create(user) {

        const { User } = this.server.models();
        const { mailService } = this.server.services();

        user.password = await Bcrypt.hash(user.password, 10);

        const newUser = await User.query().insertAndFetch(user);

        await mailService.sendWelcome(newUser);

        return newUser;
    }

    getAll() {

        const { User } = this.server.models();

        return User.query();
    }

    delete(id) {

        const { User } = this.server.models();

        return User.query().deleteById(id);
    }

    async update(id, user) {

        const { User } = this.server.models();

        if (user.password) {
            user.password = await Bcrypt.hash(user.password, 10);
        }

        return User.query().patchAndFetchById(id, user);
    }

    async login(mail, password) {

        const { User } = this.server.models();

        const user = await User.query().findOne({ mail });

        if (!user) {
            throw Boom.unauthorized('Bad credentials');
        }

        const isValid = await Bcrypt.compare(password, user.password);

        if (!isValid) {
            throw Boom.unauthorized('Bad credentials');
        }

        const token = Jwt.token.generate(
            {
                aud: 'urn:audience:iut',
                iss: 'urn:issuer:iut',
                firstName: user.firstName,
                lastName: user.lastName,
                email: user.mail,
                scope: user.scope
            },
            {
                key: 'random_string',
                algorithm: 'HS512'
            },
            {
                ttlSec: 14400 // 4 hours
            }
        );

        return token;
    }
};
