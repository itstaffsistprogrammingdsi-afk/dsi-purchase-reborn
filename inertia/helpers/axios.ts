import axios from 'axios'

const axiosIns = axios.create({
  baseURL: '/',
  withCredentials: true,
  withXSRFToken: true,
})

export default axiosIns
