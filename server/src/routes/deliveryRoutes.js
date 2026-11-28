import express from 'express';
import { getDeliveryOptions } from '../controllers/deliveryController.js';


const router = express.Router();

export default router.get('/', getDeliveryOptions);