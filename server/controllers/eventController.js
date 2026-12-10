const Event = require('../models/Event');


exports.getAllEvents = async (req, res) => {
    try {
        const filters = {};

        // Category filter
        if (req.query.category) {
            filters.category = req.query.category;
        }

        // Location filter
        if (req.query.location) {
            filters.location = req.query.location;
        }

        // Search filter
        if (req.query.search) {
            filters.title = {
                $regex: req.query.search,
                $options: 'i'
            };
        }

        // Filters ke according events fetch honge
        const events = await Event.find(filters);

        res.json(events);

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};


exports.getEventById = async (req, res) => {
    try{
        const event = await Event.findById(req.params.id);
        if(!event){
            return res.status(404).json({message:'Event not found'});
        }
        res.json(event);
    } catch(error){
        res.status(500).json({error:error.message});
    }
};


exports.createEvent = async (req, res) => {
    const {
        title,
        description,
        date,
        location,
        category,
        totalSeats,
        ticketPrice,
        image
    } = req.body;

    try {
        const event = await Event.create({
    title,
    description,
    date,
    location,
    category,
    totalSeats,
    availableSeats: totalSeats,
    ticketPrice,
    imageUrl: image,
    createdBy: req.user._id
});

        res.status(201).json(event);

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};


exports.updateEvent = async (req, res) => {
    const {title,description,date,location,category,totalSeats,availableSeats,ticketPrice,imageUrl} = req.body;
    try{
        const event = await Event.findByIdAndUpdate(req.params.id,{
            title,
            description,
            date,
            location,
            category,
            totalSeats,
            ticketPrice,
            imageUrl,
        },{new:true});
        if(!event){
            return res.status(404).json({message:'Event not found'});
        }
        res.json(event);
    } catch(error){
        res.status(500).json({error:error.message});
    }
};


exports.deleteEvent = async (req, res) => {
    try{
        const event = await Event.findByIdAndDelete(req.params.id);
        if(!event){
            return res.status(404).json({message:'Event not found'});

        }
        res.json({message:'Event deleted successfully'});
    } catch(error){
        res.status(500).json({error:error.message});
    }
};