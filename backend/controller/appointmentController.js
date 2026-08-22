import Stats from '../models/statsModel.js';
import Property from '../models/propertyModel.js';
import Appointment from '../models/appointmentModel.js';
import User from '../models/userModel.js';
import emailService from '../services/emailService.js';
import { getMeetingLinkTemplate } from '../email.js';

// Format helpers
const formatRecentProperties = (properties) => {
  return properties.map(property => ({
    type: 'property',
    description: `New property listed: ${property.title}`,
    timestamp: property.createdAt
  }));
};

const formatRecentAppointments = (appointments) => {
  return appointments.map(appointment => ({
    type: 'appointment',
    description: `${appointment.userId.name} scheduled viewing for ${appointment.propertyId.title}`,
    timestamp: appointment.createdAt
  }));
};

// Main stats controller
export const getAdminStats = async (req, res) => {
  try {
    const [
      totalProperties,
      activeListings,
      totalUsers,
      pendingAppointments,
      recentActivity,
      viewsData,
      revenue
    ] = await Promise.all([
      Property.count({}),
      Property.count({ status: 'active' }),
      User.count({}),
      Appointment.count({ status: 'pending' }),
      getRecentActivity(),
      getViewsData(),
      calculateRevenue()
    ]);

    res.json({
      success: true,
      stats: {
        totalProperties,
        activeListings,
        totalUsers,
        pendingAppointments,
        recentActivity,
        viewsData,
        revenue
      }
    });
  } catch (error) {
    console.error('Admin stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching admin statistics'
    });
  }
};

// Activity tracker
const getRecentActivity = async () => {
  try {
    const [recentProperties, recentAppointmentsRaw] = await Promise.all([
      Property.find({}, { sort: { createdAt: -1 }, limit: 5, select: 'title,created_at' }),
      Appointment.find({}, { sort: { createdAt: -1 }, limit: 5 })
    ]);

    const propertyIds = [...new Set(recentAppointmentsRaw.map(a => a.propertyId).filter(Boolean))];
    const userIds = [...new Set(recentAppointmentsRaw.map(a => a.userId).filter(Boolean))];
    const [properties, users] = await Promise.all([
      propertyIds.length ? Property.find({ _id: { $in: propertyIds } }, { select: 'title' }) : [],
      userIds.length ? User.find({ _id: { $in: userIds } }, { select: 'name' }) : []
    ]);
    const propertyMap = Object.fromEntries(properties.map(p => [p._id, p]));
    const userMap = Object.fromEntries(users.map(u => [u._id, u]));
    const recentAppointments = recentAppointmentsRaw.map(a => ({
      ...a,
      propertyId: a.propertyId ? propertyMap[a.propertyId] : null,
      userId: a.userId ? userMap[a.userId] : null,
    }));

    return [
      ...formatRecentProperties(recentProperties),
      ...formatRecentAppointments(recentAppointments)
    ].sort((a, b) => b.timestamp - a.timestamp);
  } catch (error) {
    console.error('Error getting recent activity:', error);
    return [];
  }
};

// Views analytics
const getViewsData = async () => {
  try {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const rows = await Stats.find({ method: 'GET', timestamp: { $gte: thirtyDaysAgo } }, { select: 'endpoint,timestamp' });
    const matched = rows.filter(r => /^\/api\/products\/single\//.test(r.endpoint));
    const countsByDay = {};
    for (const r of matched) {
      const day = new Date(r.timestamp).toISOString().split('T')[0];
      countsByDay[day] = (countsByDay[day] || 0) + 1;
    }
    const stats = Object.entries(countsByDay).map(([_id, count]) => ({ _id, count })).sort((a, b) => a._id.localeCompare(b._id));

    const labels = [];
    const data = [];
    for (let i = 30; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dateString = date.toISOString().split('T')[0];
      labels.push(dateString);
      
      const stat = stats.find(s => s._id === dateString);
      data.push(stat ? stat.count : 0);
    }

    return {
      labels,
      datasets: [{
        label: 'Property Views',
        data,
        borderColor: 'rgb(75, 192, 192)',
        backgroundColor: 'rgba(75, 192, 192, 0.2)',
        tension: 0.4,
        fill: true
      }]
    };
  } catch (error) {
    console.error('Error generating chart data:', error);
    return {
      labels: [],
      datasets: [{
        label: 'Property Views',
        data: [],
        borderColor: 'rgb(75, 192, 192)',
        backgroundColor: 'rgba(75, 192, 192, 0.2)',
        tension: 0.4,
        fill: true
      }]
    };
  }
};

// Revenue calculation
const calculateRevenue = async () => {
  try {
    const properties = await Property.find({}, { select: 'price' });
    return properties.reduce((total, property) => total + Number(property.price), 0);
  } catch (error) {
    console.error('Error calculating revenue:', error);
    return 0;
  }
};

// Appointment management
export const getAllAppointments = async (req, res) => {
  try {
    const raw = await Appointment.find({}, { sort: { createdAt: -1 } });
    const propertyIds = [...new Set(raw.map(a => a.propertyId).filter(Boolean))];
    const userIds = [...new Set(raw.map(a => a.userId).filter(Boolean))];
    const [properties, users] = await Promise.all([
      propertyIds.length ? Property.find({ _id: { $in: propertyIds } }, { select: 'title,location' }) : [],
      userIds.length ? User.find({ _id: { $in: userIds } }, { select: 'name,email' }) : []
    ]);
    const propertyMap = Object.fromEntries(properties.map(p => [p._id, p]));
    const userMap = Object.fromEntries(users.map(u => [u._id, u]));
    const appointments = raw.map(a => ({
      ...a,
      propertyId: a.propertyId ? propertyMap[a.propertyId] : null,
      userId: a.userId ? userMap[a.userId] : null,
    }));

    res.json({
      success: true,
      appointments
    });
  } catch (error) {
    console.error('Error fetching appointments:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching appointments'
    });
  }
};

// Schedule viewing — supports both authenticated and guest bookings
export const scheduleViewing = async (req, res) => {
  try {
    const { propertyId, date, time, notes, name, email, phone, message } = req.body;

    // req.user is set by protect middleware (may be undefined for guest route)
    const userId = req.user?._id;
    const guestEmail = email;
    const guestName = name;

    // Check if property exists
    const property = await Property.findById(propertyId);
    if (!property) {
      return res.status(404).json({
        success: false,
        message: 'Property not found'
      });
    }

    // Check for duplicate appointments
    const existingAppointment = await Appointment.findOne({
      propertyId,
      date,
      time,
      status: { $ne: 'cancelled' }
    });

    if (existingAppointment) {
      return res.status(400).json({
        success: false,
        message: 'This time slot is already booked'
      });
    }

    // Build appointment data — link user if logged in, else store guest info
    const appointmentData = {
      propertyId,
      date,
      time,
      notes: notes || message || '',
      status: 'pending',
      ...(userId && { userId }),
      ...(!userId && { guestInfo: { name: guestName, email: guestEmail, phone } })
    };

    const appointment = await Appointment.create(appointmentData);

    // Populate what we can — userId may not exist for guests
    if (appointment.propertyId) {
      appointment.propertyId = await Property.findById(appointment.propertyId);
    }
    if (userId && appointment.userId) {
      appointment.userId = await User.findById(appointment.userId);
    }

    // Send confirmation email
    const recipientEmail = userId ? req.user.email : guestEmail;
    if (recipientEmail) {
      emailService.sendAppointmentScheduled(recipientEmail, appointment, date, time, notes || message || '').catch(emailErr => {
        console.error('Confirmation email failed:', emailErr.message);
      });
    }

    // Notify admin of new booking (non-fatal)
    const userDetails = {
      name: userId ? req.user.name : (guestName || 'Guest'),
      email: userId ? req.user.email : guestEmail,
      phone: phone || '',
    };
    emailService.sendAppointmentNotificationToAdmin(appointment, userDetails).catch(err => {
      console.error('Admin appointment notification failed:', err.message);
    });

    res.status(201).json({
      success: true,
      message: 'Viewing scheduled successfully',
      appointment
    });
  } catch (error) {
    console.error('Error scheduling viewing:', error);
    res.status(500).json({
      success: false,
      message: 'Error scheduling viewing'
    });
  }
};

// Add this with other exports
export const cancelAppointment = async (req, res) => {
  try {
    const appointmentId = req.params.id;
    const appointment = await Appointment.findById(appointmentId);

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found'
      });
    }

    // Verify user owns this appointment (skip for guest bookings cancelled by admin)
    if (appointment.userId && req.user && String(appointment.userId) !== String(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to cancel this appointment'
      });
    }

    await Appointment.updateById(appointmentId, {
      status: 'cancelled',
      cancelReason: req.body.reason || 'Cancelled by user',
    });

    // Populate for the email template
    if (appointment.propertyId) {
      appointment.propertyId = await Property.findById(appointment.propertyId, { select: 'title' });
    }
    let userEmail = null;
    if (appointment.userId) {
      const u = await User.findById(appointment.userId, { select: 'email' });
      userEmail = u?.email;
      appointment.userId = u;
    }
    appointment.status = 'cancelled';
    appointment.cancelReason = req.body.reason || 'Cancelled by user';

    // Send cancellation email
    const recipientEmail = userEmail || appointment.guestInfo?.email;
    if (recipientEmail) {
      emailService.sendAppointmentStatusUpdate(recipientEmail, appointment, 'cancelled').catch(emailErr => {
        console.error('Cancellation email failed:', emailErr.message);
      });
    }

    res.json({
      success: true,
      message: 'Appointment cancelled successfully'
    });
  } catch (error) {
    console.error('Error cancelling appointment:', error);
    res.status(500).json({
      success: false,
      message: 'Error cancelling appointment'
    });
  }
};

// Add this function to get user's appointments
export const getAppointmentsByUser = async (req, res) => {
  try {
    const raw = await Appointment.find({ userId: req.user._id }, { sort: { date: 1 } });
    const propertyIds = [...new Set(raw.map(a => a.propertyId).filter(Boolean))];
    const properties = propertyIds.length
      ? await Property.find({ _id: { $in: propertyIds } }, { select: 'title,location,image' })
      : [];
    const propertyMap = Object.fromEntries(properties.map(p => [p._id, p]));
    const appointments = raw.map(a => ({
      ...a,
      propertyId: a.propertyId ? propertyMap[a.propertyId] : null,
    }));

    res.json({
      success: true,
      appointments
    });
  } catch (error) {
    console.error('Error fetching user appointments:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching appointments'
    });
  }
};

export const updateAppointmentMeetingLink = async (req, res) => {
  try {
    const { appointmentId, meetingLink } = req.body;
    
    const appointment = await Appointment.updateById(appointmentId, { meetingLink });

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found'
      });
    }

    if (appointment.propertyId) {
      appointment.propertyId = await Property.findById(appointment.propertyId);
    }
    if (appointment.userId) {
      appointment.userId = await User.findById(appointment.userId);
    }

    // Send meeting link email
    const recipientEmail = appointment.userId?.email || appointment.guestInfo?.email;
    if (recipientEmail) {
      emailService.sendEmailSafely(
        recipientEmail,
        'Your Virtual Meeting Link - BuildEstate',
        getMeetingLinkTemplate(appointment, meetingLink)
      );
    }

    res.json({
      success: true,
      message: 'Meeting link updated successfully',
      appointment
    });
  } catch (error) {
    console.error('Error updating meeting link:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating meeting link'
    });
  }
};


// Add at the end of the file

export const getAppointmentStats = async (req, res) => {
  try {
    const [pending, confirmed, cancelled, completed] = await Promise.all([
      Appointment.count({ status: 'pending' }),
      Appointment.count({ status: 'confirmed' }),
      Appointment.count({ status: 'cancelled' }),
      Appointment.count({ status: 'completed' })
    ]);

    // Get stats by day for the last 30 days
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const rows = await Appointment.find({ createdAt: { $gte: thirtyDaysAgo } }, { select: 'created_at' });
    const countsByDay = {};
    for (const r of rows) {
      const day = new Date(r.createdAt).toISOString().split('T')[0];
      countsByDay[day] = (countsByDay[day] || 0) + 1;
    }
    const dailyStats = Object.entries(countsByDay).map(([_id, count]) => ({ _id, count })).sort((a, b) => a._id.localeCompare(b._id));

    res.json({
      success: true,
      stats: {
        total: pending + confirmed + cancelled + completed,
        pending,
        confirmed,
        cancelled,
        completed,
        dailyStats
      }
    });
  } catch (error) {
    console.error('Error fetching appointment stats:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching appointment statistics'
    });
  }
};

export const submitAppointmentFeedback = async (req, res) => {
  try {
    const { id } = req.params;
    const { rating, comment } = req.body;

    const appointment = await Appointment.findById(id);

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found'
      });
    }

    if (String(appointment.userId) !== String(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to submit feedback for this appointment'
      });
    }

    await Appointment.updateById(id, {
      feedback: { rating, comment },
      status: 'completed',
    });

    res.json({
      success: true,
      message: 'Feedback submitted successfully'
    });
  } catch (error) {
    console.error('Error submitting feedback:', error);
    res.status(500).json({
      success: false,
      message: 'Error submitting feedback'
    });
  }
};

export const getUpcomingAppointments = async (req, res) => {
  try {
    const now = new Date();
    const raw = await Appointment.find({
      userId: req.user._id,
      date: { $gte: now },
      status: { $in: ['pending', 'confirmed'] }
    }, { sort: { date: 1, time: 1 }, limit: 5 });

    const propertyIds = [...new Set(raw.map(a => a.propertyId).filter(Boolean))];
    const properties = propertyIds.length
      ? await Property.find({ _id: { $in: propertyIds } }, { select: 'title,location,image' })
      : [];
    const propertyMap = Object.fromEntries(properties.map(p => [p._id, p]));
    const appointments = raw.map(a => ({
      ...a,
      propertyId: a.propertyId ? propertyMap[a.propertyId] : null,
    }));

    res.json({
      success: true,
      appointments
    });
  } catch (error) {
    console.error('Error fetching upcoming appointments:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching upcoming appointments'
    });
  }
};