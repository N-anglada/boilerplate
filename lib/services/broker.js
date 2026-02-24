'use strict';

const Amqplib = require('amqplib');
const { Service } = require('@hapipal/schmervice');

const QUEUE_NAME = 'csv-export';

module.exports = class BrokerService extends Service {

    async getConnection() {

        if (!this._connection) {
            this._connection = await Amqplib.connect(process.env.AMQP_URL || 'amqp://localhost');
        }

        return this._connection;
    }

    async publishCsvExport(adminEmail) {

        const connection = await this.getConnection();
        const channel = await connection.createChannel();

        await channel.assertQueue(QUEUE_NAME, { durable: true });

        const message = JSON.stringify({ email: adminEmail });
        channel.sendToQueue(QUEUE_NAME, Buffer.from(message), { persistent: true });

        await channel.close();
    }

    async consumeCsvExport() {

        const connection = await this.getConnection();
        const channel = await connection.createChannel();

        await channel.assertQueue(QUEUE_NAME, { durable: true });

        channel.consume(QUEUE_NAME, async (msg) => {

            if (msg) {
                const { email } = JSON.parse(msg.content.toString());

                try {
                    const { movieService, mailService } = this.server.services();

                    const movies = await movieService.getAll();

                    // Générer le CSV
                    const header = 'id,title,description,releaseDate,director,createdAt,updatedAt';
                    const rows = movies.map((m) => {

                        return `${m.id},"${m.title}","${m.description}",${m.releaseDate},"${m.director}",${m.createdAt},${m.updatedAt}`;
                    });
                    const csv = [header, ...rows].join('\n');

                    await mailService.sendCsvExport(email, csv);

                    channel.ack(msg);
                }
                catch (err) {
                    channel.nack(msg);
                }
            }
        });
    }
};
